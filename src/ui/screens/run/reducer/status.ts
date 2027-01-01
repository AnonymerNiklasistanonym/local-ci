import type { StageState } from '#local-ci/workers/states.js';

import type { PipelineReducerState } from './pipeline.js';

export const getPipelineStageStatus = (state: PipelineReducerState, stage: StageState): StageState['status'] => {
  return state.jobStates.filter((j) => j.id.startsWith(stage.id)).every((r) => r.status === 'success')
    ? 'success'
    : state.jobStates.filter((j) => j.id.startsWith(stage.id)).some((r) => r.status === 'error')
      ? 'error'
      : state.jobStates.filter((j) => j.id.startsWith(stage.id)).some((r) => r.status === 'abort')
        ? 'abort'
        : state.jobStates.filter((j) => j.id.startsWith(stage.id)).some((r) => r.status === 'warning')
          ? 'warning'
          : state.jobStates.filter((j) => j.id.startsWith(stage.id)).some((r) => r.status === 'suspended')
            ? 'suspended'
            : state.jobStates.filter((j) => j.id.startsWith(stage.id)).some((r) => r.status === 'running')
              ? 'running'
              : 'created';
};
