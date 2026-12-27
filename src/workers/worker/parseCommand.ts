import type { InternalCommand } from '#local-ci/core/config/pipeline/job/commands.js';

interface ParsedCommand {
  file: string;
  args: string[];
  shell: boolean;
}

export const parseCommand = (internalCommand: InternalCommand): ParsedCommand => {
  const { command, shell } = internalCommand;
  const shellExecution = typeof internalCommand.command === 'string';

  if (typeof command === 'string') {
    // e.g. 'npm install'
    if (shell === undefined || shell?.name === 'default') {
      return {
        args: [],
        file: command,
        shell: shellExecution,
      };
    } else {
      // Select a custom shell
      return {
        args: [...(shell.args || []), ...(shell.flag ? [shell.flag] : []), command],
        file: shell.file,
        shell: shellExecution,
      };
    }
  } else if (Array.isArray(command)) {
    // e.g. ['npm', 'install']
    if (shell === undefined || shell?.name === 'default') {
      const [file, ...args] = command;
      return {
        args,
        file,
        shell: shellExecution,
      };
    } else {
      // Select a custom shell
      return {
        args: [...(shell.args || []), ...(shell.flag ? [shell.flag] : []), ...command],
        file: shell.file,
        shell: shellExecution,
      };
    }
  } else {
    throw Error("Command can't be parsed");
  }
};
