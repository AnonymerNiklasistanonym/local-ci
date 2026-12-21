import type { Shell } from '#local-ci/core/config/preset/shells.js';

/** A list of default shells */
export const SHELLS: Record<string | 'default', Shell> = {
  bash: { file: 'bash', flag: '-c' },
  node: { file: 'node', flag: '-e' },
  // Windows
  powershell: { args: ['-NoProfile', '-NonInteractive'], file: 'powershell', flag: '-Command' },
  // Cross Platform
  pwsh: { args: ['-NoProfile', '-NonInteractive'], file: 'pwsh', flag: '-Command' },
  python: { file: 'python', flag: '-c' },
  sh: { file: 'sh', flag: '-c' },
} as const;
