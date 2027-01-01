import type { PipelineState } from '#local-ci/workers/states.js';
import type { JobState } from '#local-ci/workers/states.js';

import type { PipelineReducerState } from './pipeline.js';

export const getPipelineState = (state: PipelineReducerState): PipelineState => {
  if (state.jobStates.every((r) => r.status === 'success')) {
    return 'success';
  }
  for (const oneJobState of ['running', 'error', 'abort', 'suspended', 'warning'] satisfies JobState['status'][]) {
    if (state.jobStates.some((r) => r.status === oneJobState)) {
      return oneJobState;
    }
  }
  return 'fail';
};
