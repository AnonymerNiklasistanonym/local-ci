import { Badge } from '@inkjs/ui';
import { Box, Text } from 'ink';
import { useTranslation } from 'react-i18next';

import type { InternalStage } from '#local-ci/core/config/pipeline/pipeline.js';

import { InfoJob } from './InfoJob.js';

interface InfoStageProps {
  stage: InternalStage;
  verbose?: boolean;
}

export const InfoStage = ({ stage, verbose = false }: InfoStageProps) => {
  const { t } = useTranslation();

  const { id, name, optional, labels, internalJobs } = stage;

  return (
    <Box flexDirection="column">
      <Box flexDirection="row" gap={1}>
        <Text>
          #{id} {name ?? t('info-stage')}
        </Text>
        {optional ? <Badge color={'yellow'}>{t('info-disabled-by-default')}</Badge> : ''}
        {labels?.map((label, l) => (
          <Badge key={l} color={'magenta'}>
            <Text>:{label}</Text>
          </Badge>
        ))}
      </Box>
      {internalJobs.length > 0 && internalJobs.map((job, j) => <InfoJob key={j} job={job} verbose={verbose} />)}
    </Box>
  );
};
