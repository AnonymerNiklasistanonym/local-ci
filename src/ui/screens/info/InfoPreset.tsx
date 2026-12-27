import { Box, Text } from 'ink';

import type { Preset } from '#local-ci/core/config/preset/preset.js';

import { InfoFilter } from './InfoFilter.js';
import { InfoShells } from './InfoShells.js';
import { InfoVariables } from './InfoVariables.js';

interface InfoPresetProps {
  preset?: Preset;
  verbose?: boolean;
}

export const InfoPreset = ({ preset, verbose = false }: InfoPresetProps) => {
  return (
    <Box flexDirection="column">
      {verbose && <Text dimColor>{JSON.stringify(preset)}</Text>}
      {preset && <InfoFilter {...preset} />}
      {preset && <InfoVariables {...preset} />}
      {preset && <InfoShells {...preset} />}
    </Box>
  );
};
