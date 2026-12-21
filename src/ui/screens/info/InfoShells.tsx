import { Box, Text } from 'ink';
import { useTranslation } from 'react-i18next';

import type { Preset } from '#local-ci/core/config/preset/preset.js';

export const InfoShells = ({ shells }: Preset) => {
  const { t } = useTranslation();
  if (!shells || Object.values(shells).length === 0) return null;
  return (
    <Box flexDirection="column">
      <Text>{t('shells-info-title')}</Text>
      {Object.entries(shells).map(([key, { args, file, description, flag }]) => (
        <Box key={key} flexDirection="row" columnGap={1}>
          <Text bold>- {key}:</Text>
          <Text color={'blue'}>{file}</Text>
          {args && <Text color={'blue'}>{args.join(' ')}</Text>}
          {flag && <Text color={'blue'}>{flag}</Text>}
          {description && <Text dimColor> ({description})</Text>}
        </Box>
      ))}
    </Box>
  );
};
