import type { CommandOptionsFilter } from '#local-ci/cli/index.js';

import { LABEL_PREFIX } from '../info.js';
import type { Job } from '../pipeline/job/job.js';
import type { Stage } from '../pipeline/stage/stage.js';
import { isOnlyStage } from './filterStage.js';

const isOnlyJob = (job: Job, { only }: CommandOptionsFilter): boolean => {
  if (!only || only.length === 0) {
    return false;
  }

  const onlyJob = job.name !== undefined && only.includes(job.name);
  const onlyJobLabels = only?.filter((a) => a.startsWith(LABEL_PREFIX));
  const onlyJobLabel = job.labels?.some((label) => onlyJobLabels.includes(LABEL_PREFIX + label)) ?? false;
  return onlyJob || onlyJobLabel;
};

export const filterJob = (job: Job, { also, only, skip }: CommandOptionsFilter, jobStage: Stage): boolean => {
  const alsoLabels = also?.filter((a) => a.startsWith(LABEL_PREFIX));
  const alsoLabel = job.labels?.some((label) => alsoLabels?.includes(LABEL_PREFIX + label));

  const skipLabels = skip?.filter((a) => a.startsWith(LABEL_PREFIX));
  const skipLabel = job.labels?.some((label) => skipLabels?.includes(LABEL_PREFIX + label));

  const skipJobs = skip?.filter((a) => !a.startsWith(LABEL_PREFIX));
  const skipJob = job.name && skipJobs?.includes(job.name);

  if (skipLabel || skipJob) {
    return false;
  }

  if (alsoLabel) {
    return true;
  }

  if (only && only.length > 0) {
    const onlyJob = isOnlyJob(job, { only });
    const onlyJobStage = isOnlyStage(jobStage, { only });
    return onlyJob || onlyJobStage;
  }

  if (job.optional) {
    return false;
  }
  return true;
};
