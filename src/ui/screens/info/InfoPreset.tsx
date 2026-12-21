import { Box } from 'ink';

import type { Preset } from '#local-ci/core/config/preset/preset.js';

import { InfoFilter } from './InfoFilter.js';
import { InfoShells } from './InfoShells.js';
import { InfoVariables } from './InfoVariables.js';

interface InfoPresetProps {
  preset?: Preset;
}

export const InfoPreset = ({ preset }: InfoPresetProps) => {
  return (
    <Box flexDirection="column">
      {preset && <InfoFilter {...preset} />}
      {preset && <InfoVariables {...preset} />}
      {preset && <InfoShells {...preset} />}
    </Box>
  );
};
