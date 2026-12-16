import { Box, Text } from 'ink';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';

import type { CommandOptions } from '#local-ci/cli/index.js';
import type { JobState, PipelineState } from '#local-ci/workers/states.js';

interface InstructionsProps {
  activeJob?: JobState;
  pipelineState?: PipelineState;
  heightOffset: number;
  interactive: CommandOptions['interactive'];
}

export function InstructionsTerminal({ activeJob, interactive: _interactive, heightOffset }: InstructionsProps) {
  const { t } = useTranslation();

  const instructions = [
    activeJob && (
      <Text key="logs-scroll" dimColor>
        ↑ ↓ {t('instructions-terminal-logs-scroll')}
      </Text>
    ),
    activeJob && (
      <Text key="copy-logs" dimColor>
        l {t('instructions-terminal-copy-logs')}
      </Text>
    ),
    // TODO Implement
    //interactive && (
    //  <Text key="restart-job" dimColor>
    //    j {t('instructions-terminal-restart-job')} [TODO]
    //  </Text>
    //),
    <Text key="logs-toggle-timestamp" dimColor>
      t {t('instructions-terminal-logs-toggle-timestamps')}
    </Text>,
    activeJob && (
      <Text key="size" dimColor>
        + - {t('instructions-terminal-height')}
        {heightOffset !== 0 && ` [${heightOffset}]`}
      </Text>
    ),
  ].filter(Boolean) as ReactElement[];

  return (
    <Box flexDirection="row" flexWrap="wrap" columnGap={3}>
      {instructions}
    </Box>
  );
}
