import { Badge } from '@inkjs/ui';
import { Box, Text, useWindowSize } from 'ink';
import { useTranslation } from 'react-i18next';

import type { CommandOptionsFilter } from '#local-ci/cli/index.js';
import { isLabel, isNotALabel } from '#local-ci/core/config/updateConfig.js';
import { colors } from '#local-ci/ui/theme/index.js';

type FilterInfoProps = CommandOptionsFilter;

export const FilterInfo = ({ also, only, skip }: FilterInfoProps) => {
  const { t } = useTranslation();
  const { columns } = useWindowSize();
  const onlySorted = only?.toSorted((a, b) => a.localeCompare(b));
  const skipSorted = skip?.toSorted((a, b) => a.localeCompare(b));
  const alsoSorted = also?.toSorted((a, b) => a.localeCompare(b));
  // TODO Format labels and names differently instead of showing :
  return (
    <Box flexDirection="column">
      {onlySorted && onlySorted.length > 0 && (
        <Box flexDirection="row" columnGap={1}>
          <Text>{t('filter-info-only-run')}</Text>
          {onlySorted.filter(isNotALabel).map((a, index) => (
            <Badge key={index} color={colors.filter.only}>
              <Text>{a}</Text>
            </Badge>
          ))}
          {onlySorted.filter(isLabel).map((a, index) => (
            <Badge key={index} color={colors.filter.only}>
              <Text>{a}</Text>
            </Badge>
          ))}
        </Box>
      )}
      {skipSorted && skipSorted.length > 0 && (
        <Box flexDirection="row" columnGap={1}>
          <Text>{t('filter-info-skip')}</Text>
          {skipSorted.filter(isNotALabel).map((a, index) => (
            <Badge key={index} color={colors.filter.skip}>
              <Text>{a}</Text>
            </Badge>
          ))}
          {skipSorted.filter(isLabel).map((a, index) => (
            <Badge key={index} color={colors.filter.skip}>
              <Text>{a}</Text>
            </Badge>
          ))}
        </Box>
      )}
      {alsoSorted && alsoSorted.length > 0 && (
        <Box flexDirection="row" columnGap={1}>
          <Text>{t('filter-info-also-run')}</Text>
          {alsoSorted.filter(isNotALabel).map((a, index) => (
            <Badge key={index} color={colors.filter.also}>
              <Text>{a}</Text>
            </Badge>
          ))}
          {alsoSorted.filter(isLabel).map((a, index) => (
            <Badge key={index} color={colors.filter.also}>
              <Text>{a}</Text>
            </Badge>
          ))}
        </Box>
      )}
      <Text dimColor>{'─'.repeat(columns)}</Text>
    </Box>
  );
};
