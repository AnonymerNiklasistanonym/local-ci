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
    //logger.warn(`Job with the ID ${msg.jobId} does not exist!`);
    // throw Error(`Job with the ID ${msg.jobId} does not exist!`);
    return jobState;
  }
  // > Job is not running any more
  // TODO Why? Was it because of the logs?
  //if (jobState.status !== 'running' && jobState.status !== 'created' && msg.type !== 'exit:worker') {
  //  logger.warn({ msg }, 'Tried to update a job that was not running any more');
  //  return jobState;
  //}
  //#endregion

  //#region Update
  logger.debug({ jobId: job.id, msg });
  switch (msg.type) {
    case 'error':
      logger.error({ jobId: job.id, msg }, 'worker encountered an error');
      return {
        ...jobState,
        exitCode: 1,
        logs: [...jobState.logs, msg.log],
        status: 'error',
      };
    case 'start:worker':
      return { ...jobState, logs: [msg.log], progress: 0, status: 'created' };
    case 'start:command':
      return { ...jobState, logs: [...jobState.logs, msg.log], status: 'running' };
    case 'stdout':
    case 'stderr':
      return {
        ...jobState,
        logs: [...jobState.logs, msg.log],
      };
    case 'exit:command':
      const [, , { progress }] = msg.log;
      return {
        ...jobState,
        logs: [...jobState.logs, msg.log],
        progress,
      };
    case 'exit:commands':
      const [, , { exitCodeCommands }] = msg.log;
      return {
        ...jobState,
        exitCode: exitCodeCommands,
        logs: [...jobState.logs, msg.log],
        status: exitCodeCommands === 0 ? 'success' : job.allowedToFail ? 'warning' : 'error',
      };
    case 'exit:worker':
      const [, , { timeMsWorker }] = msg.log;
      return {
        ...jobState,
        logs: [...jobState.logs, msg.log],
        progress: 100,
        timeWorkerMs: timeMsWorker,
      };
    case 'resume':
      return {
        ...jobState,
        logs: [...jobState.logs, msg.log],
        status: jobState.status === 'suspended' ? 'running' : jobState.status,
      };
    case 'suspend':
      return {
        ...jobState,
        logs: [...jobState.logs, msg.log],
        status: jobState.status === 'running' ? 'suspended' : jobState.status,
      };
    case 'abort':
      logger.debug({ jobId: job.id, msg }, 'worker was aborted');
      return {
        ...jobState,
        exitCode: 1,
        logs: [...jobState.logs, msg.log],
        status: 'abort',
      };
  }
  throw Error(`Unsupported message from worker: ${JSON.stringify(msg)} (job=${JSON.stringify(job)})`);
  //#endregion
};
