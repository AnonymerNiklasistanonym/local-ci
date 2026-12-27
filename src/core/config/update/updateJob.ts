import type { Job } from '../pipeline/job/job.js';
import type { InternalJob } from '../pipeline/pipeline.js';
import type { Preset } from '../preset/preset.js';
import { getVariableValue } from '../resolve/getVariableValue.js';
import { getPlatformCommands, resolveInternalCommands } from '../resolve/resolvePlatformCommands.js';

interface UpdateJobProps {
  job: Job;
  preset: Preset;
  // Extra
  jobId: string;
  stageId: string;
}

export const updateJob = ({ job, jobId, preset, stageId }: UpdateJobProps): InternalJob => {
  const resolveVariable = (name: string) => getVariableValue(preset.variables, name);

  const platformCommands = getPlatformCommands(job.commands);
  const internalCommands = resolveInternalCommands(platformCommands, job.cwd, resolveVariable, preset.shells);

  return {
    ...job,
    id: jobId,
    idStage: stageId,
    internalCommands,
  } satisfies InternalJob;
};
