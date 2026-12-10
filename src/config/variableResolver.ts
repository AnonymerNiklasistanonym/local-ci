//#region Placeholder resolution

import type { Commands, PlatformCommands, RawCommand, RawOrShellCommand } from './pipeline/job/commands.js';

const PLACEHOLDER_RE = /\$\{LOCAL_CI:([^}]+)\}/g;

/** Look up a value for a placeholder name from an arbitrary context. */
export type PlaceholderResolver = (name: string) => string | undefined;

/**
 * Replace every ${LOCAL_CI:NAME} in `input` using `resolve`.
 * Unknown names are left untouched (or throw — your call).
 */
export const resolvePlaceholders = (input: string, resolve: PlaceholderResolver): string =>
  input.replace(PLACEHOLDER_RE, (match, name: string) => {
    const value = resolve(name);
    if (value === undefined) {
      throw Error(`Missing value ${name}`);
    }
    return value ?? match; // keep literal if unresolved
  });

// string | string[]  (a RawCommand)
const resolveRawCommand = (cmd: RawCommand, resolve: PlaceholderResolver): RawCommand =>
  Array.isArray(cmd) ? cmd.map((s) => resolvePlaceholders(s, resolve)) : resolvePlaceholders(cmd, resolve);

// string | string[] | ShellCommand  (a RawOrShellCommand)
const resolveRawOrShellCommand = (cmd: RawOrShellCommand, resolve: PlaceholderResolver): RawOrShellCommand => {
  if (typeof cmd === 'string') {
    return resolvePlaceholders(cmd, resolve);
  }
  if (Array.isArray(cmd)) {
    return cmd.map((s) => resolvePlaceholders(s, resolve)); // string[]
  }
  // ShellCommand
  return {
    ...cmd,
    run: resolveRawCommand(cmd.run, resolve),
    shell: resolvePlaceholders(cmd.shell, resolve),
  };
};

// Top level: Commands = RawOrShellCommand | RawOrShellCommand[]
export const resolveCommands = (commands: Commands, resolve: PlaceholderResolver): Commands =>
  Array.isArray(commands)
    ? commands.map((c) => resolveRawOrShellCommand(c, resolve))
    : resolveRawOrShellCommand(commands, resolve);

/**
 * Resolve a `PlatformCommands` value (either plain commands, or a
 * platform-keyed object whose values are commands).
 */
export const resolvePlatformCommands = (commands: PlatformCommands, resolve: PlaceholderResolver): PlatformCommands => {
  if (typeof commands === 'object' && commands !== null && !Array.isArray(commands) && !('run' in commands)) {
    const out: Record<string, Commands> = {};
    for (const [key, value] of Object.entries(commands)) {
      if (value !== undefined) {
        out[key] = resolveCommands(value, resolve);
      }
    }
    return out as PlatformCommands;
  }
  return resolveCommands(commands satisfies Commands, resolve);
};

//#endregion
