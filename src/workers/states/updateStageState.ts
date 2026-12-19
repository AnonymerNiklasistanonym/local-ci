import type { Logger } from 'pino';

import type { InternalStage } from '#local-ci/core/config/pipeline/pipeline.js';

import type { CreateWorkerJobResult } from '../createJob.js';
import type { JobState, StageState } from '../states.js';

/**
 * Update the job state if a new message is received
 *
 * @param jobState Current job state
 * @param msg New message from worker
 * @param job Current job
 * @param logger Logger
 * @returns Updated state
 */
export const updateStageState = (
  stageState: StageState,
  results: CreateWorkerJobResult[],
  jobStates: JobState[],
  stage: InternalStage,
  _logger: Logger,
): StageState => {
  //#region Do not update
  // TODO rework
  // > stage ID of the state and the message are not the same
  if (stageState.id !== stage.id) {
    return stageState;
  }
  //#endregion

  //#region Update
  const stageJobs = results.filter((a) => a.job.stageId === stageState.id);
  const failedJobs = stageJobs.filter((a) => jobStates.find((b) => b.id === a.job.id)?.status === 'error');
  const allowedToFailJobs = stageJobs.filter((a) => jobStates.find((b) => b.id === a.job.id)?.status === 'warning');
  const status =
    failedJobs.length === 0 && allowedToFailJobs.length === 0
      ? 'success'
      : failedJobs.length === 0 && allowedToFailJobs.length > 0
        ? 'warning'
        : 'error';
  return {
    ...stageState,
    progress: 100,
    status,
    timeWorkerMs: stageState.startTimeMs ? performance.now() - stageState.startTimeMs : undefined,
  };
  //#endregion
};
