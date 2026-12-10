import { platform } from 'os';

import type { Commands, PlatformCommands } from '../config/pipeline/job/commands.js';

type PlatformOverrides = Extract<PlatformCommands, { default?: unknown }>;

function isPlatformOverrides(c: PlatformCommands): c is PlatformOverrides {
  return typeof c === 'object' && c !== null && !Array.isArray(c) && !('run' in c);
}

export const resolvePlatformCommands = (commands: PlatformCommands, currentPlatform: string = platform()): Commands => {
  if (!isPlatformOverrides(commands)) return commands;
  const key = currentPlatform as keyof PlatformOverrides;
  return commands[key] ?? commands.default ?? [];
};
