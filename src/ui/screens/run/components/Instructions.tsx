import { Box, Text, useWindowSize } from 'ink';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';

import type { CommandOptions } from '#local-ci/cli/index.js';
import type { PipelineState } from '#local-ci/workers/states.js';
import pkg from '#root/package.json' with { type: 'json' };

interface InstructionsProps {
  interactive: CommandOptions['interactive'];
  pipelineState?: PipelineState;
}

export function Instructions({ interactive, pipelineState }: InstructionsProps) {
  const { columns } = useWindowSize();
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
      <Text key="skip-pipeline" dimColor>
        e {t('instructions-exit-interactive-application')}
      </Text>
    ),
    <Text key="version" dimColor>
      [v{pkg.version}]
    </Text>,
  ].filter(Boolean) as ReactElement[];

  return (
    <Box flexDirection="column">
      <Text dimColor>{'─'.repeat(columns)}</Text>
      <Box flexDirection="row" flexWrap="wrap" columnGap={3}>
        {instructions}
      </Box>
    </Box>
  );
}
