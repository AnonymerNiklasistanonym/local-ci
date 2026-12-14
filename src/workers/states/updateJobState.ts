import type { Logger } from 'pino';

import type { InternalJob } from '#local-ci/core/config/pipeline/pipeline.js';

import type { WorkerMessage } from '../messages.js';
import type { JobState } from '../states.js';

/**
 * Update the job state if a new message is received
 *
 * @param jobState Current job state
 * @param msg New message from worker
 * @param job Current job
 * @param logger Logger
 * @returns Updated state
 */
export const updateJobState = (jobState: JobState, msg: WorkerMessage, job: InternalJob, logger: Logger): JobState => {
  //#region Do not update
  // > Job ID of the state and the message are not the same
  // TODO Catch here or where its needed
  if (jobState.id !== msg.jobId) {
    // logger.warn(`Job with the ID ${msg.jobId} does not exist!`);
    // throw Error(`Job with the ID ${msg.jobId} does not exist!`);
    return jobState;
  }
  // > Job is not running any more
  // TODO Why? Was it because of the logs?
  if (jobState.status !== 'running' && jobState.status !== 'created' && msg.type !== 'exit') {
    logger.warn({ msg }, 'Tried to update a job that was not running any more');
    return jobState;
  }
  //#endregion

  //#region Update
  if (msg.type === 'start') {
    logger.debug({ job, jobId: job.id, msg }, 'worker started');
    return { ...jobState, progress: 0, status: 'running' };
  }
  if (msg.type === 'start:command') {
    logger.debug({ jobId: job.id, msg }, 'worker started with command');
    return { ...jobState };
  }
  if (msg.type === 'stdout' || msg.type === 'stderr') {
    logger.debug({ jobId: job.id, msg });
    return {
      ...jobState,
      logs: [...jobState.logs, msg.log],
    };
  }
  if (msg.type === 'command') {
    logger.debug({ jobId: job.id, msg });
    return {
      ...jobState,
      logs: [...jobState.logs, msg.log],
    };
  }
  if (msg.type === 'command:status') {
    logger.debug({ jobId: job.id, msg });
    return {
      ...jobState,
      logs: [...jobState.logs, msg.log],
    };
  }
  if (msg.type === 'done:command') {
    logger.debug({ exitCode: msg.code, jobId: job.id, msg }, 'worker done with command');
    return {
      ...jobState,
      exitCode: msg.code,
      logs: msg.logs,
      progress: msg.progress,
      // Only update this one when the worker is 100% done
      //timeWorkerMs: msg.timeWorkerMs,
    };
  }
  if (msg.type === 'error') {
    logger.error({ jobId: job.id, msg }, 'worker encountered an error');
    // TODO Terminate on error
    // TODO Log error
    return { ...jobState };
  }
  if (msg.type === 'abort') {
    logger.error({ jobId: job.id, msg }, 'worker was aborted');
    // TODO Terminate on error
    return {
      ...jobState,
      logs: [...jobState.logs, msg.log],
      status: 'abort',
      timeWorkerMs: msg.timeWorkerMs,
    };
  }
  if (msg.type === 'done') {
    logger.debug({ exitCode: msg.code, jobId: job.id, msg }, 'worker done with commands');
    // TODO Terminate on error
    return {
      ...jobState,
      exitCode: msg.code,
      logs: msg.logs,
      progress: 100,
      status: msg.code === 0 ? 'success' : job.allowedToFail ? 'warning' : 'error',
      timeWorkerMs: msg.timeWorkerMs,
    };
  }
  if (msg.type === 'exit') {
    logger.debug({ exitCode: msg.log[2].exitCode, jobId: job.id, msg }, 'worker process exited');
    return {
      ...jobState,
      logs: [...jobState.logs, msg.log],
      timeWorkerMs: msg.timeWorkerMs,
    };
  }
  return jobState;
  //#endregion
};
