import { join } from 'path';
import type { Worker } from 'worker_threads';

import type { Logger } from 'pino';

import type { InternalJob } from '#local-ci/core/config/pipeline/pipeline.js';
import { resolvePlatformCommands } from '#local-ci/core/config/resolvePlatformCommands.js';
import { name } from '#local-ci/core/info/index.js';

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
) =>
  new Promise<CreateWorkerJobResult>((resolve, reject) => {
    const logFile = join(process.cwd(), `${name}-worker-${job.id}.log`);
    const worker = createWorker(
      {
        commands: resolvePlatformCommands(job.commands),
        jobId: job.id,
        logFile: logger.level === 'debug' ? logFile : undefined,
      },
      onMessage,
      logger,
      { signal: abortSignal },
    );
    logger.debug({ job }, 'Create worker job');
    onWorkerCreation(worker);
    let code: number | undefined = undefined;
    worker.on('error', (err) => reject(err));
    worker.on('message', (msg: WorkerMessage) => {
      if (msg.type === 'done') {
        code = msg.code;
      }
    });
    worker.on('exit', () => resolve({ code, job } satisfies CreateWorkerJobResult));
    // Trigger worker
    worker.postMessage('trigger', []);
  });
