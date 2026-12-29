import { describe, it } from 'vite-plus/test';

import { assertValid } from '../utils.test.js';
import { ShellT, type Shell } from './shells.js';

describe('Shell', () => {
  it('should accept an object', () => {
    assertValid(ShellT, { file: 'pwsh' } satisfies Shell);
    assertValid(ShellT, { file: 'pwsh', flag: '-Command' } satisfies Shell);
    assertValid(ShellT, { args: [], file: 'pwsh', flag: '-Command' } satisfies Shell);
    assertValid(ShellT, { args: ['-NoProfile', '-NonInteractive'], file: 'pwsh', flag: '-Command' } satisfies Shell);
    assertValid(ShellT, { args: ['-NoProfile', '-NonInteractive'], file: 'pwsh' } satisfies Shell);
  });
});
