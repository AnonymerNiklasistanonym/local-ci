import { Badge } from '@inkjs/ui';
import { Box, Text } from 'ink';
import { useTranslation } from 'react-i18next';

import { colors } from '#local-ci/ui/theme/index.js';
import type { PipelineState } from '#local-ci/workers/states.js';

import { Line } from './Line.js';

interface ManualExitProps {
  exitCode: number;
  message: string;
  pipelineState?: PipelineState;
}

export const ManualExit = ({ exitCode, message, pipelineState }: ManualExitProps) => {
  const { t } = useTranslation();

  return (
    <Box flexDirection="column">
      <Line />
      <Box flexDirection="row" columnGap={1}>
        <Badge color={'yellow'}>{message}</Badge>
        <Text>→</Text>
        <Badge color={exitCode === 0 ? colors.exitCode.zero : colors.exitCode.nonZero}>
          {t('message-pipeline-exit-code')} {exitCode}
        </Badge>
        {pipelineState && (
          <Text dimColor>
            ({t('message-pipeline-state-title')} {t(`message-pipeline-state.${pipelineState}`)})
          </Text>
        )}
      </Box>
    </Box>
  );
};
