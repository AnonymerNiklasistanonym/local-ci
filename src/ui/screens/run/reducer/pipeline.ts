import type { Logger } from 'pino';

import type { InternalJob, InternalStage } from '#local-ci/core/config/pipeline/pipeline.js';
import type { CreateWorkerJobResult } from '#local-ci/workers/createJob.js';
import type { WorkerMessage } from '#local-ci/workers/messages.js';
import type { JobState, PipelineState, StageState } from '#local-ci/workers/states.js';
import { updateJobState } from '#local-ci/workers/states/updateJobState.js';
import { updateStageState } from '#local-ci/workers/states/updateStageState.js';

interface PipelineUiState {
  jobStates: JobState[];
  pipelineState: PipelineState;
  stageStates: StageState[];
}

export const pipelineReducerInitialState: PipelineUiState = {
  jobStates: [],
  pipelineState: undefined,
  stageStates: [],
};

export type PipelineReducerAction =
  | { type: 'run/start' }
  | { type: 'run/suspend' }
  | { type: 'run/resume' }
  | { type: 'run/finish' }
  | { type: 'job/retry'; jobId: string; stageId: string }
  | { type: 'job/update'; msg: WorkerMessage; job: InternalJob; logger: Logger }
  | { type: 'stage/add'; stage: InternalStage }
  | { type: 'stage/finish'; stage: InternalStage; results: CreateWorkerJobResult[]; logger: Logger }
  | { type: 'error'; error: Error }
  | { type: 'stop' }
  | { type: 'reset' };

export const pipelineReducer = (state: PipelineUiState, action: PipelineReducerAction): PipelineUiState => {
  switch (action.type) {
    case 'run/start':
      return { ...state, jobStates: [], pipelineState: 'running', stageStates: [] };

    case 'stage/add':
      const newStageState: StageState = {
        id: action.stage.id,
        name: action.stage.name,
        progress: 0,
        startDate: Date.now(),
        startTimeMs: performance.now(),
        status: 'running',
      };
      const newJobStates: JobState[] = action.stage.internalJobs.map((newJob, indexJob) => ({
        id: `${action.stage.id}.${indexJob + 1}`,
        logs: [],
        name: newJob.name,
        progress: 0,
        startDate: Date.now(),
        startTimeMs: performance.now(),
        status: 'created',
      }));
      return {
        ...state,
        jobStates: [...state.jobStates, ...newJobStates],
        stageStates: [...state.stageStates, newStageState],
      };

    case 'job/retry': {
      // TODO
      const jobState = state.jobStates.find((j) => j.id === action.jobId);
      if (!jobState) return state;
      return {
        ...state,
        // reset just this job's runtime state, keep its id/name
        jobStates: state.jobStates.map((j) =>
          j.id === action.jobId
            ? { ...j, logs: [], progress: 0, startDate: Date.now(), startTimeMs: performance.now(), status: 'created' }
            : j,
        ),
      };
    }

    case 'job/update':
      return {
        ...state,
        jobStates: state.jobStates.map((j) => updateJobState(j, action.msg, action.job, action.logger)),
      };

    case 'stage/finish':
      // A job is a hard failure only if it failed AND is not allowed to fail
      const hardFailures = action.results.filter((r) => (r.error || r.code !== 0) && !r.job.allowedToFail);
      //const stageHasError = state.jobStates.some((r) => r.status === 'error');

      return {
        ...state,
        pipelineState: hardFailures.length > 0 ? 'error' : 'running',
        stageStates: state.stageStates.map((s) =>
          updateStageState(s, action.results, state.jobStates, action.stage, action.logger),
        ),
      };

    case 'run/suspend':
      return { ...state, pipelineState: state.pipelineState === 'running' ? 'suspended' : state.pipelineState };

    case 'run/resume':
      return { ...state, pipelineState: state.pipelineState === 'suspended' ? 'running' : state.pipelineState };

    case 'run/finish':
      const notSuccessful = state.jobStates.some((r) => r.status !== 'success');
      const hasError = state.jobStates.some((r) => r.status === 'error');
      // TODO What about the other states?
      return { ...state, pipelineState: !notSuccessful ? 'success' : hasError ? 'error' : 'warning' };

    case 'stop':
      return { ...state, pipelineState: 'fail' };

    case 'error':
      return { ...state, pipelineState: 'error' };

    case 'reset':
      return pipelineReducerInitialState;
  }
  throw Error('Not yet implemented');
};
