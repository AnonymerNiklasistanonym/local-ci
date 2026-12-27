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

// Get data with which the worker is started
const { allowedToFail, columns, internalCommands, jobId, logFile, spawnLockBuffer } = workerData as WorkerData;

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
    for (const { command, cwd, shell } of internalCommands) {
      let currentExitCode: number | null = 0;
      indexCommand++;

      let file: string;
      let args: string[];
      const shellExecution = typeof command === 'string';

      const startedAtCommand = performance.now();

      if (typeof command === 'string') {
        // e.g. 'npm install'
        if (shell === undefined || shell?.name === 'default') {
          file = command;
          args = [];
        } else {
          // Select a custom shell
          file = shell.file;
          args = [...(shell.args || []), ...(shell.flag ? [shell.flag] : []), command];
        }
      } else if (Array.isArray(command)) {
        // e.g. ['npm', 'install']
        if (shell === undefined || shell?.name === 'default') {
          [file, ...args] = command;
        } else {
          // Select a custom shell
          file = shell.file;
          args = [...(shell.args || []), ...(shell.flag ? [shell.flag] : []), ...command];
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
              commands: internalCommands.length,
              commandsIndex: indexCommand,
              customShell: shell,
              env,
              file,
              parsedCommand: typeof command === 'string' ? command : command.join(' '),
              shell: shellExecution,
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

      await log('spawn command', { args, customShell: shell, cwd, file, shell });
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
              shell: shellExecution,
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
            shell: shellExecution,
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
                  progress: (indexCommand / internalCommands.length) * 100,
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

const exitCode = await main();
await onExit(exitCode);

// Triggered by process.exit
process.on('exit', async () => {
  await log('exit');
});
