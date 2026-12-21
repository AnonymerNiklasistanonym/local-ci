import { Badge } from '@inkjs/ui';
import { Box, Text } from 'ink';

import type { Stage } from '#local-ci/core/config/pipeline/stage/stage.js';
import type { Preset } from '#local-ci/core/config/preset/preset.js';

import { InfoJob } from './InfoJob.js';

interface InfoStageProps {
  indexStage: number;
  stage: Stage;
  preset?: Preset;
}

export const InfoStage = ({ indexStage, preset, stage }: InfoStageProps) => {
  return (
    <Box flexDirection="column">
      <Box flexDirection="row" gap={1}>
        <Text>
          #{indexStage} {stage.name ?? 'Stage'}
        </Text>
        {stage.mandatory ? <Badge color={'yellow'}>mandatory</Badge> : ''}
        {stage.optional ? <Badge color={'yellow'}>disabled by default</Badge> : ''}
        {stage.labels?.map((label, l) => (
          <Badge key={l} color={'magenta'}>
            <Text>:{label}</Text>
          </Badge>
        ))}
      </Box>
      {stage.jobs.length > 0 &&
        stage.jobs.map((job, j) => <InfoJob key={j} indexStage={indexStage} indexJob={j} job={job} preset={preset} />)}
    </Box>
  );
};
