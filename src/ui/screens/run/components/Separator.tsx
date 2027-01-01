import { useTranslation } from 'react-i18next';

import { name } from '#local-ci/core/info/index.js';
import { LineWithLabel } from '#local-ci/ui/components/LineWithLabel.js';
import { statusColor } from '#local-ci/ui/constants/status.js';
import type { PipelineState } from '#local-ci/workers/states.js';
import pkg from '#root/package.json' with { type: 'json' };

interface SeparatorProps {
  configName: string;
  presetName: string;
  pipelineState: PipelineState | undefined;
}

export const Separator = ({ configName, pipelineState, presetName }: SeparatorProps) => {
  const { t } = useTranslation();

  return (
    <LineWithLabel
      prefix={`${configName}: ${presetName}`}
      prefixColor={'gray'}
      suffix={`${name} v${pkg.version} [h]`}
      suffixColor={'gray'}
      label={pipelineState ? t(`message-pipeline-state.${pipelineState}`) : undefined}
      labelColor={pipelineState ? statusColor[pipelineState] : undefined}
    />
  );
};
