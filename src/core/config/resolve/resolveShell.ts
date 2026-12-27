import { SHELLS } from '#local-ci/workers/shells.js';

import type { Shell, Shells } from '../preset/shells.js';

export const resolveShell = (shells: Shells | undefined, name: string): Shell | undefined =>
  (shells && name in shells && shells[name]) || (name in SHELLS && SHELLS[name]) || undefined;
