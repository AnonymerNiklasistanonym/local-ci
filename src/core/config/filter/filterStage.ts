import type { CommandOptionsFilter } from '#local-ci/cli/index.js';

import { LABEL_PREFIX } from '../info.js';
import type { Stage } from '../pipeline/stage/stage.js';

export const isLabel = (a: string) => a.startsWith(LABEL_PREFIX);
export const isNotALabel = (a: string) => !isLabel(a);

export const filterStage = (stage: Stage, { also, skip }: CommandOptionsFilter): boolean => {
  const alsoLabels = also?.filter((a) => a.startsWith(LABEL_PREFIX));
  const allowLabel = stage.labels?.some((label) => alsoLabels?.includes(LABEL_PREFIX + label));

  const skipLabels = skip?.filter((a) => a.startsWith(LABEL_PREFIX));
  const skipLabel = stage.labels?.some((label) => skipLabels?.includes(LABEL_PREFIX + label));

  const skipStages = skip?.filter((a) => !a.startsWith(LABEL_PREFIX));
  const skipStage = stage.name && skipStages?.includes(stage.name);

  // TODO Other cases

  if (stage.optional) {
    if (!allowLabel) {
      return false;
    }
  }
  if (skipLabel || skipStage) {
    return false;
  }
  return true;
};
