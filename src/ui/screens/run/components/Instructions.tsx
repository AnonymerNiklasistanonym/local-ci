import { Box, Text } from 'ink';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';

import type { CommandOptions } from '#local-ci/cli/index.js';
import { Line } from '#local-ci/ui/components/Line.js';
import type { PipelineState } from '#local-ci/workers/states.js';
import pkg from '#root/package.json' with { type: 'json' };

interface InstructionsProps {
  interactive: CommandOptions['interactive'];
  pipelineState?: PipelineState;
  presetName: string;
}

interface InteractiveToStringProps {
  interactive: CommandOptions['interactive'];
}

function InteractiveToString({ interactive }: InteractiveToStringProps) {
  const { t } = useTranslation();

  if (typeof interactive === 'boolean') {
    return interactive ? t('generic.on') : t('generic.off');
  }
  return t(`message-pipeline-state.${interactive}`);
}

export function Instructions({ interactive, pipelineState, presetName }: InstructionsProps) {
  const { t } = useTranslation();

  const instructions = [
    <Text key="switch-job" dimColor>
      ← → {t('instructions-switch-job')}
    </Text>,
    <Text key="quit-application" dimColor>
      q {t('instructions-quit-application')}
    </Text>,
    interactive && (
      <Text key="restart-pipeline" dimColor>
        r {t('instructions-restart-pipeline')}
      </Text>
    ),
    pipelineState === 'running' && (
      <Text key="skip-pipeline" dimColor>
        s {t('instructions-skip-pipeline')}
      </Text>
    ),
    interactive && pipelineState !== 'running' && (
      <Text key="exit-interactive-application" dimColor>
        e {t('instructions-exit-interactive-application')}
      </Text>
    ),
    (interactive || pipelineState === 'running') && (
      <Text key="switch-interactive-mode" dimColor>
        i {t('instructions-switch-interactive-mode')} [<InteractiveToString interactive={interactive} />]
      </Text>
    ),
    (pipelineState === 'running' || pipelineState === 'suspended') && (
      <Text key="toggle-pause-resume" dimColor>
        p {pipelineState === 'running' ? t('instructions-toggle-pause') : t('instructions-toggle-resume')}
      </Text>
    ),
    <Text key="version" dimColor>
      [v{pkg.version} ({presetName})]
    </Text>,
  ].filter((v): v is ReactElement => v !== undefined && v !== false);

  return (
    <Box flexDirection="column">
      <Line />
      <Box flexDirection="row" flexWrap="wrap" columnGap={3}>
        {instructions}
      </Box>
    </Box>
  );
}
