import { Box, Text } from 'ink';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';

import type { WorkerStatus } from '#local-ci/workers/states.js';

interface InstructionsProps {
  activeJobStatus: WorkerStatus;
  heightOffset: number;
  showMaximized: boolean;
}

export function InstructionsTerminal({ activeJobStatus, heightOffset, showMaximized: maximized }: InstructionsProps) {
  const { t } = useTranslation();

  const instructions = [
    <Text key="logs-scroll" dimColor>
      ↑ ↓ {t('instructions-terminal-logs-scroll')}
    </Text>,
    <Text key="copy-logs" dimColor>
      c {t('instructions-terminal-copy-logs')}
    </Text>,
    activeJobStatus !== 'running' && activeJobStatus !== 'suspended' && (
      <Text key="restart-job" dimColor>
        j {t('instructions-terminal-restart-job')}
      </Text>
    ),
    <Text key="logs-toggle-timestamp" dimColor>
      t {t('instructions-terminal-logs-toggle-timestamps')}
    </Text>,
    <Text key="size" dimColor>
      + - {t('instructions-terminal-height')}
      {heightOffset !== 0 && ` [${heightOffset}]`}
    </Text>,
    <Text key="logs-toggle-minimize-maximize" dimColor>
      m {maximized ? t('instructions-terminal-logs-minimize') : t('instructions-terminal-logs-maximize')}
    </Text>,
  ].filter((v): v is ReactElement => v !== undefined);

  return (
    <Box flexDirection="row" flexWrap="wrap" columnGap={3}>
      {instructions}
    </Box>
  );
}
