#!/usr/bin/env node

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
import { logToFile } from './worker/logToFile.js';
import { parseCommand } from './worker/parseCommand.js';
import { spawnChildProcess } from './worker/spawnChildProcess.js';

// Get data with which the worker is started
// oxlint-disable-next-line typescript/no-unsafe-type-assertion
const { allowedToFail, columns, internalCommands, jobId, logFile, spawnLockBuffer } = workerData as WorkerData;

const log = async (tag: string, extra?: unknown): Promise<void> =>
  logFile ? logToFile(logFile, tag, extra) : undefined;

await log('start');

const send = async (msg: WorkerMessage): Promise<WorkerLog> => {
  await log('send message', msg);
  parentPort!.postMessage(msg, {});
  return msg.log;
};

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

const startedAtGlobal = performance.now();

const logs: WorkerLog[] = [];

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
    for (const internalCommand of internalCommands) {
      const { command, cwd, shell: customShell } = internalCommand;
      const { args, file, shell } = parseCommand(internalCommand);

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

      let currentExitCode: number | null = 0;
      indexCommand++;

      const startedAtCommand = performance.now();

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
              customShell,
              cwd: cwd ?? process.cwd(),
              env,
              file,
              parsedCommand: typeof command === 'string' ? command : command.join(' '),
              shell,
            },
          ],
          type: 'start:command',
        } satisfies StartCommandMessage),
      );

      await log('spawn command', { args, customShell: shell, cwd, file, shell });
      currentExitCode = await new Promise<number>((resolve) => {
        const child = spawnChildProcess({
          args,
          cwd,
          env,
          file,
          shell,
          spawnLockBuffer,
        });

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
