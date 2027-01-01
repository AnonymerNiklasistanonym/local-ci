// oxlint-disable unicorn/require-post-message-target-origin

import { isAbsolute, join } from 'path';
import { pathToFileURL } from 'url';
import { Worker } from 'worker_threads';

import type { Logger } from 'pino';

import type { WorkerContext, WorkerData } from './data.js';
import type { WorkerMessage } from './messages/message.js';

/** The worker path may be different when bundled */
const workerPath = typeof __WORKER_PATH__ !== 'undefined' ? __WORKER_PATH__ : join(import.meta.dirname, 'worker.js');

// Create a spawn lock on Windows to separate spawn calls that are somehow blocking each other
const spawnLock =
  process.platform === 'win32' ? new Int32Array(new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT)) : undefined;

/**
 * Create a worker
 *
 * @param workerData Data the worker should receive
 * @param onMessage Callback to whenever a new message from the worker is received
 * @param logger Logger
 * @param workerContext
 * @returns A new worker object
 */
export const createWorker = (
  workerData: WorkerData,
  onMessage: (msg: WorkerMessage) => void,
  logger: Logger,
  workerContext: WorkerContext,
): Worker => {
  const workerUrl = isAbsolute(workerPath) ? pathToFileURL(workerPath) : new URL(workerPath, import.meta.url);
  const worker = new Worker(workerUrl, {
    name: workerData.jobId,
    workerData: {
      ...workerData,
      spawnLockBuffer: spawnLock?.buffer,
    },
  });
  const workerThreadId = worker.threadId;

  // TODO Doesn't work yet
  let workerAborted = false;

  //#region Abort signal
  const onAbort = () => {
    logger.debug({ job: workerData.jobId }, 'Received on abort signal, abort job');
    // graceful exit by notifying the worker to exit
    worker.postMessage({ reason: workerContext.signal.reason, type: 'abort' });
    // force terminate after grace period is reached (2s)
    const timer = setTimeout(() => {
      logger.debug({ job: workerData.jobId }, 'Grace period exceeded, terminate worker');
      workerAborted = true;
      worker.terminate().catch((err) => logger.error(err));
    }, 2_000);
    timer.unref?.();
    worker.once('exit', () => {
      if (!workerAborted) {
        logger.debug({ job: workerData.jobId }, 'Worker exited before grace period expired');
      }
      clearTimeout(timer);
    });
  };

  if (workerContext.signal.aborted) onAbort();
  else workerContext.signal.addEventListener('abort', onAbort, { once: true });
  // Clean up the listener when the worker exits normally
  worker.once('exit', () => workerContext.signal.removeEventListener('abort', onAbort));
  //#endregion

  //#region Message logging
  worker.on('message', (msg: WorkerMessage) => {
    onMessage(msg);
  });
  worker.on('messageerror', (err) => {
    logger.error(err, 'worker messageerror');
  });
  worker.on('online', () => {
    logger.debug('worker online');
  });
  worker.on('exit', (code) => {
    workerContext.signal.removeEventListener('abort', onAbort);
    logger.debug({ code }, 'worker exit');

    if (spawnLock && Atomics.compareExchange(spawnLock, 0, workerThreadId, 0) === workerThreadId) {
      Atomics.notify(spawnLock, 0);
    }
  });
  worker.on('error', (err) => {
    workerContext.signal.removeEventListener('abort', onAbort);
    logger.error(err, 'worker error');
  });
  //#endregion

  return worker;
};
