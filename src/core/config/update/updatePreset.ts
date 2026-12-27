import type { CommandOptionsFilter } from '#local-ci/cli/index.js';

import { mergeFilters } from '../filter/mergeFilters.js';
import type { Preset } from '../preset/preset.js';

interface UpdatePresetProps {
  preset: Preset;
  cliFilter: CommandOptionsFilter;
}

export const updatePreset = ({ cliFilter, preset }: UpdatePresetProps): Preset => {
  return {
    ...preset,
    ...mergeFilters(preset, cliFilter),
  } satisfies Preset;
};
