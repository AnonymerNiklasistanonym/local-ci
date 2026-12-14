import type { Worker } from 'worker_threads';

import type { Logger } from 'pino';

import type { InternalJob } from '#local-ci/core/config/pipeline/pipeline.js';
import { getPlatformCommands } from '#local-ci/core/config/variableResolver.js';

import { createWorker } from './create.js';
import type { WorkerMessage } from './messages.js';

export interface CreateWorkerJobResult {
  code?: number;
  job: InternalJob;
}

/**
 * Create a wrapper function around starting a worker that can be awaited
 *
 * @param job The job which the worker belongs to
 * @param onMessage The new message from the worker of the job
 * @param onWorkerCreation Callback for when the worker is created
 * @param abortSignal
 * @param logger
 * @returns A promise for when the worker successfully exited
 */
export const createWorkerJob = (
  job: InternalJob,
  onMessage: (msg: WorkerMessage) => void,
  onWorkerCreation: (worker: Worker) => void,
  abortSignal: AbortSignal,
  logger: Logger,
  logFile?: string,
) =>
  new Promise<CreateWorkerJobResult>((resolve, reject) => {
    const worker = createWorker(
      {
        allowedToFail: job.allowedToFail,
        commands: getPlatformCommands(job.commands),
        cwd: job.cwd,
        jobId: job.id,
        logFile,
      },
      onMessage,
      logger,
      { signal: abortSignal },
    );
    logger.debug({ id: job.id }, 'Worker: creation');
    onWorkerCreation(worker);
    let code: number | undefined = undefined;
    worker.on('error', (err) => {
      logger.debug({ err, id: job.id }, 'Worker: error');
      reject(err);
    });
    worker.on('message', (msg: WorkerMessage) => {
      logger.debug({ id: job.id, type: msg.type }, 'Worker: message');
      if (msg.type === 'done') {
        logger.debug({ code: msg.code, id: job.id }, 'Worker: done');
        code = msg.code;
      }
    });
    worker.on('exit', () => {
      logger.debug({ code, id: job.id }, 'Worker: exit');
      resolve({ code, job } satisfies CreateWorkerJobResult);
    });
    // Trigger worker
    // worker.postMessage('trigger', []);
  });
