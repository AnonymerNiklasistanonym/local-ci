import type { Worker } from 'worker_threads';

import type { Logger } from 'pino';

import type { InternalJob } from '#local-ci/core/config/pipeline/pipeline.js';
import type { Shells } from '#local-ci/core/config/preset/shells.js';
import { getPlatformCommands } from '#local-ci/core/config/variableResolver.js';

import { createWorker } from './create.js';
import type { WorkerMessage } from './messages.js';
import { SHELLS } from './shells.js';

export interface CreateWorkerJobResult {
  code?: number;
  error?: Error;
  job: InternalJob;
}

/**
 * Create a wrapper function around starting a worker that can be awaited
 *
 * @param job The job which the worker belongs to
 * @param onMessage The new message from the worker of the job
 * @param onWorkerCreation Callback for when the worker is created
 * @param abortSignal
 * @param columns suggest an output width if a program wants that information via a environment variable
 * @param logger
 * @returns A promise for when the worker successfully exited
 */
export const createWorkerJob = (
  job: InternalJob,
  onMessage: (msg: WorkerMessage) => void,
  onWorkerCreation: (worker: Worker) => void,
  abortSignal: AbortSignal,
  columns: number,
  logger: Logger,
  logFile?: string,
  shells?: Shells,
) =>
  new Promise<CreateWorkerJobResult>((resolve) => {
    const worker = createWorker(
      {
        allowedToFail: job.allowedToFail,
        columns,
        commands: getPlatformCommands(job.commands),
        cwd: job.cwd,
        jobId: job.id,
        logFile,
        shells: { ...SHELLS, ...shells },
      },
      onMessage,
      logger,
      { signal: abortSignal },
    );
    logger.debug({ id: job.id }, 'Worker: creation');
    onWorkerCreation(worker);

    let workerExitCode: number | undefined;
    let commandsExitCode: number | undefined;
    let error: Error | undefined;

    worker.on('error', (err) => {
      logger.debug({ err, id: job.id }, 'Worker: error');
      error = err instanceof Error ? err : new Error(`Unknown error: ${JSON.stringify(err)}`);
    });

    worker.on('message', (msg: WorkerMessage) => {
      logger.debug({ id: job.id, type: msg.type }, 'Worker: message');
      if (msg.type === 'exit:worker') {
        const [, , { exitCode }] = msg.log;
        logger.debug({ exitCode, id: job.id }, 'Worker: exit:worker');
        workerExitCode = exitCode;
      }
      if (msg.type === 'exit:commands') {
        const [, , { exitCodeCommands }] = msg.log;
        logger.debug({ exitCodeCommands, id: job.id }, 'Worker: exit:commands');
        commandsExitCode = exitCodeCommands;
      }
      if (msg.type === 'error') {
        const [, , { errorMessage }] = msg.log;
        logger.debug({ errorMessage, id: job.id }, 'Worker: error');
        error = new Error(`Worker threw an error: ${errorMessage}`);
      }
    });

    worker.on('exit', () => {
      logger.debug({ commandsExitCode, error, id: job.id, workerExitCode }, 'Worker: exit');

      const code = commandsExitCode ?? workerExitCode;
      resolve({ code, error, job } satisfies CreateWorkerJobResult);
    });
  });
