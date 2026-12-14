#!/usr/bin/env node

// TODO Windows execution blocks

import { spawn, type StdioOptions } from 'child_process';
import { appendFile } from 'fs/promises';
import { parentPort, threadId, workerData } from 'worker_threads';

import { stamp } from 'liepoch';

import type { WorkerData } from './data.js';
import type {
  WorkerLog,
  WorkerLogAbort,
  WorkerLogCmd,
  WorkerLogExit,
  WorkerLogStdoutStderr,
  WorkerMessage,
} from './messages.js';
import { SHELLS } from './shells.js';

const WAIT_FOR_HOST_TRIGGER = false;

// Get data with which the worker is started
const { allowedToFail, commands, cwd, jobId, logFile, spawnLockBuffer } = workerData as WorkerData;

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

log('worker was spawned', workerData);
const startedAtGlobal = performance.now();

const send = async (msg: WorkerMessage) => {
  await log('send message', msg);
  parentPort!.postMessage(msg, {});
};

const main = async () => {
  send({ jobId, threadId, type: 'start' });
  const startedAt = performance.now();
  const logs: WorkerLog[] = [];

  try {
    let indexCommand = 0;
    let finalExitCode: number | null = 0;
    for (const command of Array.isArray(commands) ? commands : [commands]) {
      let currentExitCode: number | null = 0;
      indexCommand++;

      let file: string;
      let args: string[];
      let shell: boolean;
      const logsCommand: WorkerLog[] = [];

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
      const logMsgCmd: WorkerLogCmd = [
        stamp(),
        'command',
        typeof parsedCommand === 'string' ? parsedCommand : parsedCommand.join(' '),
        shellKind === 'default'
          ? undefined
          : { args: [...(argsShell ?? []), flagShell], file: fileShell, name: shellKind },
      ];
      logsCommand.push(logMsgCmd);
      await send({
        indexCommand,
        jobId,
        log: logMsgCmd,
        type: 'command',
      });

      await send({
        command: parsedCommand,
        indexCommand,
        jobId,
        type: 'start:command',
      });

      const env: NodeJS.ProcessEnv = {
        ...process.env, // Keep existing environment variables (default behavior)
        CLICOLOR_FORCE: '1', // Force color output (fallow)
        // COLUMNS: '120', // Size of the output
        FORCE_COLOR: '1', // Force color output (vite)
      } as const;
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
          const logMsg: WorkerLogStdoutStderr = [stamp(), 'stdout', d.toString()];
          logsCommand.push(logMsg);
          await send({
            indexCommand,
            jobId,
            log: logMsg,
            type: 'stdout',
          });
        });
        child.stderr.on('data', async (d: Buffer) => {
          const logMsg: WorkerLogStdoutStderr = [stamp(), 'stderr', d.toString()];
          logsCommand.push(logMsg);
          await send({
            indexCommand,
            jobId,
            log: logMsg,
            type: 'stderr',
          });
        });

        child.on('error', async (err) => {
          await send({
            indexCommand,
            jobId,
            text: err.message,
            type: 'error',
          });
          logsCommand.push([
            stamp(),
            'command:status',
            { error: err.message, timeMs: performance.now() - startedAtCommand },
          ] as WorkerLog);
          await send({
            code: 1,
            indexCommand,
            jobId,
            logs: logsCommand,
            progress: (indexCommand / (Array.isArray(parsedCommand) ? parsedCommand : [parsedCommand]).length) * 100,
            timeWorkerMs: performance.now() - startedAtCommand,
            type: 'done:command',
          });
          resolve(1);
        });

        child.on('close', async (code) => {
          logsCommand.push([
            stamp(),
            'command:status',
            { exitCode: code ?? 0, timeMs: performance.now() - startedAtCommand },
          ]);
          await send({
            code: code ?? 0,
            indexCommand,
            jobId,
            logs: logsCommand,
            progress: (indexCommand / (Array.isArray(parsedCommand) ? parsedCommand : [parsedCommand]).length) * 100,
            timeWorkerMs: performance.now() - startedAtCommand,
            type: 'done:command',
          });
          resolve(code ?? 0);
        });
      });
      logs.push(...logsCommand);

      // Make sure that a bad final exit code is not being changed to a good exit code
      // TODO Maybe change the API to have a return value with multiple exit codes?
      if (finalExitCode === 0) {
        finalExitCode = currentExitCode;
      }

      // Abort command execution if a command does not exit with success
      if (currentExitCode !== 0 && allowedToFail !== 'subcommands') {
        await send({
          code: currentExitCode,
          jobId,
          logs,
          timeWorkerMs: performance.now() - startedAt,
          type: 'done',
        });
        return;
      }
    }
    await send({
      code: finalExitCode,
      jobId,
      logs,
      timeWorkerMs: performance.now() - startedAt,
      type: 'done',
    });
    await log('done');
  } catch (err) {
    await send({
      jobId,
      text: err instanceof Error ? err.message : JSON.stringify(err),
      type: 'error',
    });
    await send({
      code: -1,
      jobId,
      logs,
      timeWorkerMs: performance.now() - startedAt,
      type: 'done',
    });
  }
};

const onExit = async (exitCode: number) => {
  const logMsg: WorkerLogExit = [stamp(), 'exit', { exitCode }];
  // TODO Find better solution than broken timeWorkerMs
  await send({ jobId, log: logMsg, timeWorkerMs: performance.now() - startedAtGlobal, type: 'exit' });
  await log('worker exit', { exitCode });
  await log('exit');
};

parentPort?.on('message', async (msg) => {
  await log('received other host message', msg);
  if (msg.type === 'abort') {
    // TODO Add type to abort message
    const logMsg: WorkerLogAbort = [stamp(), 'abort', { reason: msg.reason as string }];
    await send({
      jobId,
      log: logMsg,
      // TODO Find better solution than broken timeWorkerMs
      timeWorkerMs: performance.now() - startedAtGlobal,
      type: 'abort',
    });
    // TODO Cleanup?
    await onExit(1);
  }
});

if (WAIT_FOR_HOST_TRIGGER) {
  // Wait to be triggered before starting
  await log('wait for host message');

  parentPort!.once('message', async (msgHost) => {
    await log('received host message', msgHost);
    await main();
    process.exit(1);
  });
} else {
  await main();
  process.exit(1);
}

// Triggered by process.exit
process.on('exit', async (exitCode) => {
  await onExit(exitCode);
});
