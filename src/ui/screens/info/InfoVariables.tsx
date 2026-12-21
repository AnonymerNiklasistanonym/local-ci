import { Box, Text } from 'ink';
import { useTranslation } from 'react-i18next';

import type { Preset } from '#local-ci/core/config/preset/preset.js';

export const InfoVariables = ({ variables }: Preset) => {
  const { t } = useTranslation();
  if (!variables || Object.values(variables).length === 0) return null;
  return (
    <Box flexDirection="column">
      <Text>{t('variables-info-title')}</Text>
      {Object.entries(variables).map(([key, value]) => (
        <Box key={key} flexDirection="row" columnGap={1}>
          <Text bold>- {key}: </Text>
          <Text color={'blue'}>{typeof value === 'string' ? value : JSON.stringify(value)}</Text>
        </Box>
      ))}
    </Box>
  );
};
