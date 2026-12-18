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
  if (jobState.status !== 'running' && jobState.status !== 'created' && msg.type !== 'exit:worker') {
    logger.warn({ msg }, 'Tried to update a job that was not running any more');
    return jobState;
  }
  //#endregion

  //#region Update
  logger.debug({ jobId: job.id, msg });
  if (msg.type === 'start:worker') {
    return { ...jobState, logs: [msg.log], progress: 0, status: 'created' };
  }
  if (msg.type === 'start:command') {
    return { ...jobState, logs: [...jobState.logs, msg.log], status: 'running' };
  }
  if (msg.type === 'stdout' || msg.type === 'stderr') {
    return {
      ...jobState,
      logs: [...jobState.logs, msg.log],
    };
  }
  if (msg.type === 'exit:command') {
    const [, , { progress }] = msg.log;
    return {
      ...jobState,
      logs: [...jobState.logs, msg.log],
      progress,
    };
  }
  if (msg.type === 'exit:commands') {
    const [, , { exitCodeCommands }] = msg.log;
    return {
      ...jobState,
      exitCode: exitCodeCommands,
      logs: [...jobState.logs, msg.log],
      status: exitCodeCommands === 0 ? 'success' : job.allowedToFail ? 'warning' : 'error',
    };
  }
  if (msg.type === 'error') {
    logger.error({ jobId: job.id, msg }, 'worker encountered an error');
    return {
      ...jobState,
      exitCode: 1,
      logs: [...jobState.logs, msg.log],
      status: 'error',
    };
  }
  if (msg.type === 'abort') {
    logger.error({ jobId: job.id, msg }, 'worker was aborted');
    return {
      ...jobState,
      exitCode: 1,
      logs: [...jobState.logs, msg.log],
      status: 'abort',
    };
  }
  if (msg.type === 'exit:worker') {
    const [, , { timeMsWorker }] = msg.log;
    return {
      ...jobState,
      logs: [...jobState.logs, msg.log],
      progress: 100,
      timeWorkerMs: timeMsWorker,
    };
  }
  return jobState;
  //#endregion
};
