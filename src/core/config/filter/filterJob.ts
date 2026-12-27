import type { CommandOptionsFilter } from '#local-ci/cli/index.js';

import { LABEL_PREFIX } from '../info.js';
import type { Job } from '../pipeline/job/job.js';

export const filterJob = (job: Job, { also, skip }: CommandOptionsFilter): boolean => {
  const alsoLabels = also?.filter((a) => a.startsWith(LABEL_PREFIX));
  const allowLabel = job.labels?.some((label) => alsoLabels?.includes(LABEL_PREFIX + label));

  const skipLabels = skip?.filter((a) => a.startsWith(LABEL_PREFIX));
  const skipLabel = job.labels?.some((label) => skipLabels?.includes(LABEL_PREFIX + label));

  const skipJobs = skip?.filter((a) => !a.startsWith(LABEL_PREFIX));
  const skipJob = job.name && skipJobs?.includes(job.name);

  // TODO Other cases

  if (job.optional) {
    if (!allowLabel) {
      return false;
    }
  }
  if (skipLabel || skipJob) {
    return false;
  }
  return true;
};
