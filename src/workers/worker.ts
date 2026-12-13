#!/usr/bin/env node

import { spawn } from 'child_process';
import { appendFileSync } from 'fs';
import { parentPort, threadId, workerData } from 'worker_threads';

import { stamp } from 'liepoch';

import type { WorkerData } from './data.js';
import type { WorkerLog, WorkerMessage } from './messages.js';

// Get data with which the worker is started
const { commands, cwd, jobId, logFile } = workerData as WorkerData;

const log = (tag: string, extra?: unknown) => {
  if (!logFile) return;
  const line =
    `[${new Date().toISOString()}] [thread ${threadId}] [pid ${process.pid}] ${tag}` +
    (extra !== undefined ? ` ${JSON.stringify(extra)}` : '') +
    '\n';
  try {
    appendFileSync(logFile, line);
  } catch {
    // don't let logging errors stop the worker
  }
};

// Wait to be triggered before starting
log('wait for host message', workerData);

const send = (msg: WorkerMessage) => {
  log('send message', msg);
  parentPort!.postMessage(msg, {});
};

parentPort!.once('message', async (msgHost) => {
  log('received host message', msgHost);
  send({ jobId, threadId, type: 'start' });
  const startedAt = performance.now();
  const logs: WorkerLog[] = [];

  try {
    let indexCommand = 0;
    let currentExitCode: number | null = 0;
    for (const command of Array.isArray(commands) ? commands : [commands]) {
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

      if (typeof parsedCommand === 'string') {
        // Shell mode: pass the whole string, let the shell parse it
        file = parsedCommand;
        args = [];
        shell = true;
        logsCommand.push([stamp(), 'command', parsedCommand]);
      } else if (Array.isArray(parsedCommand)) {
        // argv mode: already split, no shell
        [file, ...args] = parsedCommand;
        shell = false;
        logsCommand.push([stamp(), 'command', parsedCommand.join(' ')]);
      } else {
        throw Error("Command can't be parsed");
      }
      send({
        indexCommand,
        jobId,
        text: typeof parsedCommand === 'string' ? parsedCommand : parsedCommand.join(' '),
        type: 'command',
      });

      currentExitCode = await new Promise<number>((resolve) => {
        send({
          command: parsedCommand,
          indexCommand,
          jobId,
          type: 'start:command',
        });
        const child = spawn(file, args, {
          cwd,
          env: {
            ...process.env, // Keep existing environment variables (default behavior)
            CLICOLOR_FORCE: '1', // Force color output (fallow)
            // COLUMNS: '120', // Size of the output
            FORCE_COLOR: '1', // Force color output (vite)
          },
          shell,
          stdio: ['ignore', 'pipe', 'pipe'],
        });

        child.stdout.on('data', (d: Buffer) => {
          logsCommand.push([stamp(), 'stdout', d.toString()]);
          send({
            indexCommand,
            jobId,
            text: d.toString(),
            type: 'stdout',
          });
        });
        child.stderr.on('data', (d: Buffer) => {
          logsCommand.push([stamp(), 'stderr', d.toString()]);
          send({
            indexCommand,
            jobId,
            text: d.toString(),
            type: 'stderr',
          });
        });

        child.on('error', (err) => {
          send({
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
          send({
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

        child.on('close', (code) => {
          logsCommand.push([
            stamp(),
            'command:status',
            { exitCode: code ?? 0, timeMs: performance.now() - startedAtCommand },
          ]);
          send({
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

      // Abort command execution if a command does not exit with success
      if (currentExitCode !== 0) {
        send({
          code: currentExitCode,
          jobId,
          logs,
          timeWorkerMs: performance.now() - startedAt,
          type: 'done',
        });
        return;
      }
    }
    send({
      code: currentExitCode,
      jobId,
      logs,
      timeWorkerMs: performance.now() - startedAt,
      type: 'done',
    });
    log('done');
  } catch (err) {
    send({
      jobId,
      text: err instanceof Error ? err.message : JSON.stringify(err),
      type: 'error',
    });
    send({
      code: -1,
      jobId,
      logs,
      timeWorkerMs: performance.now() - startedAt,
      type: 'done',
    });
  }
});

process.on('exit', (code) => {
  send({ code, jobId, type: 'exit' });
});
