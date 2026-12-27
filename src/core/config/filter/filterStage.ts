import type { CommandOptionsFilter } from '#local-ci/cli/index.js';

import { LABEL_PREFIX } from '../info.js';
import type { Stage } from '../pipeline/stage/stage.js';

export const isLabel = (a: string) => a.startsWith(LABEL_PREFIX);
export const isNotALabel = (a: string) => !isLabel(a);

export const isOnlyStage = (stage: Stage, { only }: CommandOptionsFilter): boolean => {
  if (!only || only.length === 0) {
    return false;
  }
  const onlyStage = stage.name !== undefined && only.includes(stage.name);
  const onlyStageLabels = only?.filter((a) => a.startsWith(LABEL_PREFIX));
  const onlyStageLabel = stage.labels !== undefined && stage.labels.some((label) => onlyStageLabels.includes(label));

  return onlyStage || onlyStageLabel;
};

export const filterStage = (stage: Stage, { also, skip }: CommandOptionsFilter): boolean => {
  const alsoLabels = also?.filter((a) => a.startsWith(LABEL_PREFIX));
  const alsoLabel = stage.labels?.some((label) => alsoLabels?.includes(LABEL_PREFIX + label));

  const skipLabels = skip?.filter((a) => a.startsWith(LABEL_PREFIX));
  const skipLabel = stage.labels?.some((label) => skipLabels?.includes(LABEL_PREFIX + label));

  const skipStages = skip?.filter((a) => !a.startsWith(LABEL_PREFIX));
  const skipStage = stage.name && skipStages?.includes(stage.name);

  if (skipLabel || skipStage) {
    return false;
  }

  if (alsoLabel) {
    return true;
  }

  if (stage.optional) {
    return false;
  }

  return true;
};
