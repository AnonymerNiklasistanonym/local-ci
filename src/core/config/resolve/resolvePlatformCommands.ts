//#region Placeholder resolution

import { platform as currentPlatform } from 'os';

import { SHELLS } from '#local-ci/workers/shells.js';

import type { Commands, InternalCommand, PlatformCommands, RawOrShellCommand } from '../pipeline/job/commands.js';
import type { Preset } from '../preset/preset.js';
import { resolveShell } from './resolveShell.js';
import { resolveVariablesInString, type ResolveFunc } from './resolveVariablesInString.js';

/**
 * Get the actual command values for a specific platform.
 */
export const getPlatformCommands = (commands: PlatformCommands, platform = currentPlatform()): Commands => {
  if (typeof commands === 'object' && commands !== null && !Array.isArray(commands) && !('run' in commands)) {
    if (platform in commands) {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      const platformCommands = commands[platform as keyof typeof commands];
      if (platformCommands !== undefined) {
        return platformCommands; // No assertion needed; TS narrows automatically
      }
      throw Error(`Platform was in commands but its commands are undefined`);
    }
    if (commands.default !== undefined) {
      return commands.default;
    }
    throw Error(`No matching or default platform key was found`);
  }
  return commands;
};

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

const resolveRawOrShellCommand = (
  command: RawOrShellCommand,
  cwd: string | undefined,
  resolveFunc: ResolveFunc,
  shells: Preset['shells'],
): InternalCommand => {
  const updatedCwd = cwd ? resolveVariablesInString(cwd, resolveFunc) : cwd;
  const internalCommandsData = {
    cwd: updatedCwd,
  };

  if (typeof command === 'string') {
    // e.g. 'npm install' (single command interpreted by shell executor)
    return {
      ...internalCommandsData,
      command: resolveVariablesInString(command, resolveFunc),
    };
  }

  if (isStringArray(command)) {
    // e.g. ['npm', 'install'] (single command)
    return {
      ...internalCommandsData,
      command: command.map((subCommand) => resolveVariablesInString(subCommand, resolveFunc)),
    };
  }

  if (typeof command === 'object' && command !== null && 'run' in command) {
    const { run: commands, shell } = command;
    const name = resolveVariablesInString(shell, resolveFunc);
    const foundShell = resolveShell({ ...SHELLS, ...shells }, name);

    if (name !== 'default' && foundShell === undefined) {
      throw Error(`Unable to find shell '${name}'`);
    }

    const { file, flag, args } = foundShell || { file: '<default>' };

    const internalCommandsShellData = {
      cwd: updatedCwd,
      shell:
        name !== 'default'
          ? {
              args,
              file,
              flag,
              name,
            }
          : undefined,
    };

    if (typeof command.run === 'string') {
      // e.g. 'npm install' (single command interpreted by shell executor)
      return {
        ...internalCommandsShellData,
        command: [resolveVariablesInString(command.run, resolveFunc)],
      };
    }

    if (isStringArray(commands)) {
      // e.g. ['npm', 'install'] (single command)
      return {
        ...internalCommandsShellData,
        command: commands.map((subCommand) => resolveVariablesInString(subCommand, resolveFunc)),
      };
    }
  }

  throw Error(
    `Resolving command to internal command is not yet implemented for ${JSON.stringify({ command, shells })}`,
  );
};

export const resolveInternalCommands = (
  commands: Commands,
  cwd: string | undefined,
  resolveFunc: ResolveFunc,
  shells: Preset['shells'],
): InternalCommand[] => {
  // Convert for ease of use all commands to raw or shell command array
  const actualCommands: RawOrShellCommand[] = [];

  if (typeof commands === 'string') {
    // e.g. String interpreted as command: "npm install && npm test"
    actualCommands.push(commands);
  } else if (isStringArray(commands)) {
    // e.g. Multiple strings interpreted as commands: ["npm install", "npm test"]
    actualCommands.push(...commands);
  } else if (typeof commands === 'object' && commands !== null && 'run' in commands) {
    // e.g. Custom shell command: { shell: "pwsh", command: "npm install && npm test" }
    //                            { shell: "pwsh", command: ["npm install", "npm test"] }
    actualCommands.push(commands);
  } else {
    actualCommands.push(...commands);
  }

  return actualCommands.map((actualCommand) => resolveRawOrShellCommand(actualCommand, cwd, resolveFunc, shells));
};
//#endregion
