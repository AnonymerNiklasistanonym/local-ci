import { Badge } from '@inkjs/ui';
import { Box, Text, renderToString, useApp } from 'ink';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import type { CommandReturnValue } from '#local-ci/cli/index.js';
import type { GenericViewProps } from '#local-ci/ui/App.js';

import { InfoPreset } from './InfoPreset.js';
import { InfoStage } from './InfoStage.js';

interface InfoViewProps extends GenericViewProps {
  renderAsString?: boolean;
}

export function InfoView({ config, logger, renderAsString, presetName, ...other }: InfoViewProps) {
  const { exit } = useApp();
  const { t } = useTranslation();

  const { displayName, pipeline, preset } = config;

  useEffect(() => {
    const additionalOutput = () =>
      renderToString(
        <InfoView
          config={config}
          logger={logger}
          presetName={presetName}
          {...other}
          interactive={false}
          renderAsString
        />,
        {
          columns: process.stdout.columns,
        },
      );
    exit({ additionalOutput, exitCode: 0 } satisfies CommandReturnValue);
  }, [config, exit, logger, other, presetName]);

  if (!renderAsString) {
    return <></>;
  }

  return (
    <Box flexDirection="column" rowGap={1}>
      <Text bold color="cyan">
        {displayName} ({presetName})
      </Text>

      {/* Legend */}
      <Box columnGap={1}>
        <Text bold dimColor>
          {t('legend-info-title')}
        </Text>
        <Badge color={'yellow'}>Property</Badge>
        <Badge color={'magenta'}>:Label</Badge>
        <Badge color={'gray'}>Working Directory</Badge>
        <Badge color={'blue'}>Shell</Badge>
      </Box>

      {/* The selected preset */}
      <InfoPreset preset={preset} verbose={other.verbose} />

      {/* The current stages */}
      {pipeline.internalStages.map((stage, i) => (
        <InfoStage key={i} stage={stage} verbose={other.verbose} />
      ))}
    </Box>
  );
}
