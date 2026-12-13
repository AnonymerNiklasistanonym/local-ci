import { Badge } from '@inkjs/ui';
import { Box, Text, renderToString, useApp } from 'ink';
import { useEffect } from 'react';

import type { CommandReturnValue } from '#local-ci/cli/index.js';
import type { GenericViewProps } from '#local-ci/ui/App.js';

import { InfoStage } from './InfoStage.js';

interface InfoViewProps extends GenericViewProps {
  renderAsString?: boolean;
}

export function InfoView({ config, logger, renderAsString, ...other }: InfoViewProps) {
  const { exit } = useApp();

  useEffect(() => {
    const additionalOutput = () =>
      renderToString(<InfoView config={config} logger={logger} {...other} interactive={false} renderAsString />, {
        columns: process.stdout.columns,
      });
    exit({ additionalOutput, exitCode: 0 } satisfies CommandReturnValue);
  }, [exit, config, logger, other]);

  if (!renderAsString) {
    return <></>;
  }

  return (
    <Box flexDirection="column" rowGap={1}>
      <Text bold color="cyan">
        {config.displayName}
      </Text>

      {/* Legend */}
      <Box columnGap={1}>
        <Text bold dimColor>
          Legend:
        </Text>
        <Badge color={'yellow'}>Property</Badge>
        <Badge color={'magenta'}>:Label</Badge>
        <Badge color={'gray'}>Working Directory</Badge>
        <Badge color={'blue'}>Shell</Badge>
      </Box>

      {/* The current stages */}
      {config.pipeline.stages.map((stage, i) => (
        <InfoStage
          key={i}
          indexStage={i}
          // TODO Select preset
          preset={config.presets ? config.presets[0] : { name: 'none' }}
          stage={stage}
        />
      ))}
    </Box>
  );
}
