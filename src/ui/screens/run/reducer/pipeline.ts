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
  | { type: 'error'; error: Error }
  | { type: 'job/retry'; jobId: string }
  | { type: 'job/retry/finish' }
  | { type: 'job/update'; msg: WorkerMessage; job: InternalJob; logger: Logger }
  | { type: 'reset' }
  | { type: 'run/finish' }
  | { type: 'run/resume' }
  | { type: 'run/start' }
  | { type: 'run/suspend' }
  | { type: 'stage/add'; stage: InternalStage }
  | { type: 'stage/finish'; stage: InternalStage; results: CreateWorkerJobResult[]; logger: Logger }
  | { type: 'stop' };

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
      return {
        ...state,
        jobStates: state.jobStates.map((j) =>
          j.id === action.jobId
            ? {
                ...j,
                progress: 0,
                startDate: Date.now(),
                startTimeMs: performance.now(),
                status: 'created',
              }
            : j,
        ),
        pipelineState: 'running',
        stageStates: state.stageStates.map((s) =>
          action.jobId.startsWith(s.id)
            ? {
                ...s,
                progress:
                  (state.jobStates.filter((j) => j.id.startsWith(s.id)).filter((j) => j.status !== 'success').length /
                    state.jobStates.filter((j) => j.id.startsWith(s.id)).length) *
                  100,
                status: 'running',
              }
            : s,
        ),
      };
    }

    case 'job/retry/finish': {
      // TODO Extract state determination
      return {
        ...state,
        pipelineState: state.jobStates.every((r) => r.status === 'success')
          ? 'success'
          : state.jobStates.some((r) => r.status === 'error')
            ? 'error'
            : state.jobStates.some((r) => r.status === 'abort')
              ? 'fail'
              : state.jobStates.some((r) => r.status === 'warning')
                ? 'warning'
                : state.jobStates.some((r) => r.status === 'suspended')
                  ? 'suspended'
                  : state.jobStates.some((r) => r.status === 'running')
                    ? 'running'
                    : state.pipelineState,
        stageStates: state.stageStates.map((s) => ({
          ...s,
          progress:
            (state.jobStates.filter((j) => j.id.startsWith(s.id)).filter((j) => j.status !== 'success').length /
              state.jobStates.filter((j) => j.id.startsWith(s.id)).length) *
            100,
          // TODO Extract state determination
          status: state.jobStates.filter((j) => j.id.startsWith(s.id)).every((r) => r.status === 'success')
            ? 'success'
            : state.jobStates.filter((j) => j.id.startsWith(s.id)).some((r) => r.status === 'error')
              ? 'error'
              : state.jobStates.filter((j) => j.id.startsWith(s.id)).some((r) => r.status === 'abort')
                ? 'abort'
                : state.jobStates.filter((j) => j.id.startsWith(s.id)).some((r) => r.status === 'warning')
                  ? 'warning'
                  : state.jobStates.filter((j) => j.id.startsWith(s.id)).some((r) => r.status === 'suspended')
                    ? 'suspended'
                    : state.jobStates.filter((j) => j.id.startsWith(s.id)).some((r) => r.status === 'running')
                      ? 'running'
                      : s.status,
        })),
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
        stageStates: state.stageStates.map((s) => updateStageState(s, action.results, state.jobStates, action.stage)),
      };

    case 'run/suspend':
      return { ...state, pipelineState: state.pipelineState === 'running' ? 'suspended' : state.pipelineState };

    case 'run/resume':
      return { ...state, pipelineState: state.pipelineState === 'suspended' ? 'running' : state.pipelineState };

    case 'run/finish': {
      const notSuccessful = state.jobStates.some((r) => r.status !== 'success');
      const hasError = state.jobStates.some((r) => r.status === 'error');
      // TODO What about the other states?
      return { ...state, pipelineState: !notSuccessful ? 'success' : hasError ? 'error' : 'warning' };
    }

    case 'stop':
      return { ...state, pipelineState: 'fail' };

    case 'error':
      return { ...state, pipelineState: 'error' };

    case 'reset':
      return pipelineReducerInitialState;
  }
  throw Error('Not yet implemented');
};
