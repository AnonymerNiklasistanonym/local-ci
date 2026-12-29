import { describe, it } from 'vite-plus/test';

import { assertValid } from '../utils.test.js';
import { PresetT, type Preset } from './preset.js';

describe('Preset', () => {
  it('should accept an object', () => {
    assertValid(PresetT, {} satisfies Preset);
    assertValid(PresetT, {
      also: [],
      only: [],
      skip: [],
      variables: {},
    } satisfies Preset);
  });
});
