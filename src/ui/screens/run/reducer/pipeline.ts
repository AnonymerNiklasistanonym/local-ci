import type { Logger } from 'pino';

import type { InternalJob, InternalStage } from '#local-ci/core/config/pipeline/pipeline.js';
import type { WorkerMessage } from '#local-ci/workers/messages/message.js';
import type { JobState, PipelineState, StageState } from '#local-ci/workers/states.js';
import { updateJobState } from '#local-ci/workers/states/updateJobState.js';

import { getPipelineState } from './state.js';
import { getPipelineStageStatus } from './status.js';

export interface PipelineReducerState {
  jobStates: JobState[];
  pipelineState: PipelineState | undefined;
  stageStates: StageState[];
  /**
   * Keep track of which stage is currently being run
   * TODO How about reruns of jobs -> is there a better way
   */
  currentStage: string | undefined;
}

export const pipelineReducerInitialState: PipelineReducerState = {
  currentStage: undefined,
  jobStates: [],
  pipelineState: undefined,
  stageStates: [],
};

export type PipelineReducerAction =
  | { type: 'error'; error: Error }
  | { type: 'job/start'; jobId: string }
  | { type: 'job/retry'; jobId: string }
  | { type: 'job/retry/finish' }
  | { type: 'job/update'; msg: WorkerMessage; job: InternalJob; logger: Logger }
  | { type: 'reset' }
  | { type: 'run/resume' }
  | { type: 'run/start'; stages: InternalStage[] }
  | { type: 'run/suspend' }
  | { type: 'stage/update' }
  | { type: 'stop' };

export const pipelineReducer = (state: PipelineReducerState, action: PipelineReducerAction): PipelineReducerState => {
  switch (action.type) {
    case 'run/start':
      const jobStates: JobState[] = [];
      const stageStates: StageState[] = [];

      let firstStageId: string | undefined;
      for (const stage of action.stages) {
        if (firstStageId === undefined) {
          firstStageId = stage.id;
        }
        stageStates.push({
          id: stage.id,
          name: stage.name,
          progress: 0,
          status: 'created',
        });
        jobStates.push(
          ...stage.internalJobs.map(
            (newJob, indexJob) =>
              ({
                id: `${stage.id}.${indexJob + 1}`,
                logs: [],
                name: newJob.name,
                progress: 0,
                status: 'created',
              }) satisfies JobState,
          ),
        );
      }
      return { ...state, currentStage: firstStageId, jobStates, pipelineState: 'created', stageStates };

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
                // TODO This is bad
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
        pipelineState: getPipelineState(state),
        stageStates: state.stageStates.map((s) => ({
          ...s,
          progress:
            (state.jobStates.filter((j) => j.id.startsWith(s.id)).filter((j) => j.status !== 'success').length /
              state.jobStates.filter((j) => j.id.startsWith(s.id)).length) *
            100,
          status: getPipelineStageStatus(state, s),
        })),
      };
    }

    case 'job/start':
      // If a job is started mark it as such
      return {
        ...state,
        jobStates: state.jobStates.map((j) =>
          j.id === action.jobId
            ? {
                ...j,
                progress: 0,
                startDate: Date.now(),
                startTimeMs: performance.now(),
                status: 'running',
              }
            : j,
        ),
        pipelineState: getPipelineState(state),
        // TODO Update stages
      };

    case 'job/update':
      // If a job exits update the pipeline (e.g. update the current stage)
      const currentStage = state.currentStage;
      if (currentStage === undefined) return state;
      // TODO Warning/Error can be possible
      let nextStage: string | undefined = currentStage;

      const allJobsSucceeded = state.jobStates
        .filter((j) => j.id.startsWith(currentStage))
        .every((j) => j.status === 'success');

      if (allJobsSucceeded) {
        // Get ordered list of stage IDs
        const stageIds = state.stageStates.map((s) => s.id);
        const currentIndex = stageIds.indexOf(currentStage);

        // Move to the next stage if one exists
        if (currentIndex !== -1 && currentIndex < stageIds.length - 1) {
          nextStage = stageIds[currentIndex + 1];
        } else {
          nextStage = undefined;
        }
      }
      return {
        ...state,
        currentStage: nextStage,
        jobStates: state.jobStates.map((j) => updateJobState(j, action.msg, action.job, action.logger)),
        pipelineState: getPipelineState(state),
        // TODO Update stages
      };

    case 'run/suspend':
      return { ...state, pipelineState: state.pipelineState === 'running' ? 'suspended' : state.pipelineState };

    case 'run/resume':
      return { ...state, pipelineState: state.pipelineState === 'suspended' ? 'running' : state.pipelineState };

    case 'stage/update': {
      // TODO Update stage States
      return {
        ...state,
        currentStage: state.currentStage,
        pipelineState: getPipelineState(state),
        stageStates: state.stageStates,
      };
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
