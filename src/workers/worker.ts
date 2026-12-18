#!/usr/bin/env node

// TODO Windows execution blocks

import { spawn, type StdioOptions } from 'child_process';
import { appendFile } from 'fs/promises';
import { parentPort, threadId, workerData } from 'worker_threads';

import { stamp } from 'liepoch';

import type { WorkerData } from './data.js';
import type {
  CommandOutputMessage,
  ExitCommandMessage,
  ExitCommandsMessage,
  StartCommandMessage,
  WorkerAbortMessage,
  WorkerErrorMessage,
  WorkerExitMessage,
  WorkerLog,
  WorkerMessage,
  WorkerStartMessage,
} from './messages.js';
import { SHELLS } from './shells.js';

const WAIT_FOR_HOST_TRIGGER = false;

// Get data with which the worker is started
const { allowedToFail, columns, commands, cwd, jobId, logFile, spawnLockBuffer } = workerData as WorkerData;

/** On Windows lock spawn calls so they do not depend on each other for some reason */
const spawnLock = spawnLockBuffer ? new Int32Array(spawnLockBuffer) : undefined;

const log = async (tag: string, extra?: unknown) => {
  if (!logFile) return;
  const line =
    `[${new Date().toISOString()}] [thread ${threadId}] [pid ${process.pid}] ${tag}` +
    (extra !== undefined ? ` ${JSON.stringify(extra)}` : '') +
    '\n';
  try {
    await appendFile(logFile, line);
  } catch {
    // don't let logging errors stop the worker
  }
};

await log('start');
const startedAtGlobal = performance.now();

const send = async (msg: WorkerMessage): Promise<WorkerLog> => {
  await log('send message', msg);
  parentPort!.postMessage(msg, {});
  return msg.log;
};

const getJobProgress = <T>(index: number, elements: T | T[]) =>
  (index / (Array.isArray(elements) ? elements : [elements]).length) * 100;

const logs: WorkerLog[] = [];

const onExit = async (exitCode = 0) => {
  logs.push(
    await send({
      jobId,
      log: [stamp(), 'exit:worker', { exitCode, timeMsWorker: performance.now() - startedAtGlobal }],
      type: 'exit:worker',
    } satisfies WorkerExitMessage),
  );
  await log('exit');
  process.exit(exitCode);
};

const main = async (): Promise<number> => {
  const startedAt = performance.now();
  logs.push(
    await send({
      jobId,
      log: [stamp(), 'start:worker', { allowedToFail, threadId }],
      type: 'start:worker',
    } satisfies WorkerStartMessage),
  );

  try {
    let indexCommand = 0;
    let finalExitCode: number | null = 0;
    const commandList = Array.isArray(commands) ? commands : [commands];
    for (const command of commandList) {
      let currentExitCode: number | null = 0;
      indexCommand++;

      let file: string;
      let args: string[];
      let shell: boolean;

      const startedAtCommand = performance.now();

      const parsedCommand =
        typeof command === 'string' || Array.isArray(command) ? command : 'run' in command ? command.run : undefined;
      // TODO use shell
      // const _parsedShell = typeof command !== 'string' && 'shell' in command ? command.shell : undefined;

      const shellKind =
        typeof command === 'object' && command !== null && 'shell' in command ? command.shell : 'default';
      const {
        file: fileShell,
        flag: flagShell,
        args: argsShell,
      } = shellKind !== 'default'
        ? SHELLS[shellKind as keyof typeof SHELLS]
        : {
            args: [],
            file: 'none',
            flag: 'none',
          };

      if (typeof parsedCommand === 'string') {
        if (shellKind === 'default') {
          file = parsedCommand;
          args = [];
          // Pass the whole string, let the shell parse it
          shell = true;
        } else if (shellKind in SHELLS) {
          // Select a custom shell
          file = fileShell;
          args = [...(argsShell ?? []), flagShell, parsedCommand];
          // switch to argv mode: already split, no shell
          shell = false;
        } else {
          // TODO Add in the future
          throw Error('Custom shells are not yet supported');
        }
      } else if (Array.isArray(parsedCommand)) {
        [file, ...args] = parsedCommand;

        if (shellKind === 'default') {
          [file, ...args] = parsedCommand;
          // argv mode: already split, no shell
          shell = false;
        } else if (shellKind in SHELLS) {
          // Select a custom shell
          file = fileShell;
          args = [...(argsShell ?? []), flagShell, ...parsedCommand];
          // switch to argv mode: already split, no shell
          shell = false;
        } else {
          // TODO Add in the future
          throw Error('Custom shells are not yet supported');
        }
      } else {
        throw Error("Command can't be parsed");
      }

      const env: NodeJS.ProcessEnv = {
        ...process.env, // Keep existing environment variables (default behavior)
        CLICOLOR_FORCE: '1', // Force color output (fallow)
        ...(columns
          ? {
              COLUMNS: `${columns}`, // Size of the output
            }
          : {}),
        FORCE_COLOR: '1', // Force color output (vite)
      } as const;

      logs.push(
        await send({
          jobId,
          log: [
            stamp(),
            'start:command',
            {
              args,
              commands: commandList.length,
              commandsIndex: indexCommand,
              customShell:
                shellKind in SHELLS
                  ? {
                      args: [flagShell],
                      file: fileShell,
                      name: shellKind,
                    }
                  : undefined,
              env,
              file,
              parsedCommand: typeof parsedCommand === 'string' ? parsedCommand : parsedCommand.join(' '),
              shell,
            },
          ],
          type: 'start:command',
        } satisfies StartCommandMessage),
      );

      /**
       * Capture output without input: The index corresponds to the child process's standard streams:
       * - 0: stdin (ignore = Child receives no input)
       * - 1: stdout (pipe = Capture standard output)
       * - 2: stderr (pipe = Capture error output)
       */
      const stdio: StdioOptions = ['ignore', 'pipe', 'pipe'] as const;

      await log('spawn command', { args, cwd, file, shell, shellKind });
      currentExitCode = await new Promise<number>((resolve) => {
        let child;

        if (spawnLock) {
          // If on windows and spawn lock exists guard the spawning of child processes
          let owner = Atomics.compareExchange(spawnLock, 0, 0, threadId);
          while (owner !== 0) {
            Atomics.wait(spawnLock, 0, owner);
            owner = Atomics.compareExchange(spawnLock, 0, 0, threadId);
          }
          try {
            child = spawn(file, args, {
              cwd,
              env,
              shell,
              stdio,
            });
          } finally {
            if (spawnLock) {
              Atomics.store(spawnLock, 0, 0);
              Atomics.notify(spawnLock, 0);
            }
          }
        } else {
          child = spawn(file, args, {
            cwd,
            env,
            shell,
            stdio,
          });
        }

        if (child.stdout === null) {
          throw Error('spawned process stdout was null');
        }
        if (child.stderr === null) {
          throw Error('spawned process stderr was null');
        }

        child.stdout.on('data', async (d: Buffer) => {
          logs.push(
            await send({
              jobId,
              log: [stamp(), 'stdout', d.toString()],
              type: 'stdout',
            } satisfies CommandOutputMessage),
          );
        });
        child.stderr.on('data', async (d: Buffer) => {
          logs.push(
            await send({
              jobId,
              log: [stamp(), 'stderr', d.toString()],
              type: 'stderr',
            } satisfies CommandOutputMessage),
          );
        });

        child.on('error', async (err) => {
          logs.push(
            await send({
              jobId,
              log: [stamp(), 'error', { errorMessage: err instanceof Error ? err.message : JSON.stringify(err) }],
              type: 'error',
            } satisfies WorkerErrorMessage),
          );
          await onExit(1);
        });

        child.on('close', async (code) => {
          logs.push(
            await send({
              jobId,
              log: [
                stamp(),
                'exit:command',
                {
                  allowedToFail,
                  exitCodeCommand: code ?? 0,
                  progress: getJobProgress(indexCommand, parsedCommand),
                  timeMsCommand: performance.now() - startedAtCommand,
                },
              ],
              type: 'exit:command',
            } satisfies ExitCommandMessage),
          );
          resolve(code ?? 0);
        });
      });

      // Make sure that a bad final exit code is not being changed to a good exit code
      // TODO Maybe change the API to have a return value with multiple exit codes?
      if (finalExitCode === 0) {
        finalExitCode = currentExitCode;
      }

      // Abort command execution if a command does not exit with success
      if (currentExitCode !== 0 && allowedToFail !== 'subcommands') {
        break;
      }
    }
    logs.push(
      await send({
        jobId,
        log: [
          stamp(),
          'exit:commands',
          {
            exitCodeCommands: finalExitCode,
            timeMsCommands: performance.now() - startedAt,
          },
        ],
        type: 'exit:commands',
      } satisfies ExitCommandsMessage),
    );
    await log('done');
    return finalExitCode;
  } catch (err) {
    logs.push(
      await send({
        jobId,
        log: [stamp(), 'error', { errorMessage: err instanceof Error ? err.message : JSON.stringify(err) }],
        type: 'error',
      } satisfies WorkerErrorMessage),
    );
    return 1;
  }
};

parentPort?.on('message', async (msg) => {
  await log('received other host message', msg);
  if (msg.type === 'abort') {
    logs.push(
      await send({
        jobId,
        log: [stamp(), 'abort', { reason: msg.reason ?? undefined }],
        type: 'abort',
      } satisfies WorkerAbortMessage),
    );
    await onExit(1);
  }
});

if (WAIT_FOR_HOST_TRIGGER) {
  // Wait to be triggered before starting
  await log('wait for host message');

  parentPort!.once('message', async (msgHost) => {
    await log('received host message', msgHost);
    const exitCode = await main();
    await onExit(exitCode);
  });
} else {
  const exitCode = await main();
  await onExit(exitCode);
}

// Triggered by process.exit
process.on('exit', async () => {
  await log('exit');
});
