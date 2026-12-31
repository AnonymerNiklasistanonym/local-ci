import { stripVTControlCharacters } from 'node:util';

import clipboardy from 'clipboardy';

import { humanTimeDuration } from '#local-ci/core/utils/humanTimeDuration.js';
import { humanTimestamp } from '#local-ci/core/utils/humanTimestamp.js';
import type { ShellInfo } from '#local-ci/workers/messages.js';
import type { JobState } from '#local-ci/workers/states.js';

import { createJobStateDisplayName, createJobStateInfo } from './state.js';

const createCommandInfo = ({ customShell, cwd, shell }: ShellInfo) => {
  const infos: string[] = [`CWD: ${cwd ?? process.cwd()}`];

  if (customShell) {
    infos.push(
      `Custom Shell: ${customShell.name} (${[customShell.file, ...(customShell.args ?? []), customShell.flag].join(' ')})`,
    );
  }

  infos.push(`Shell: ${shell ? 'none' : 'system'}`);

  return infos.join(' | ');
};

export const copyLogs = (jobStage: JobState, showTimestamps: boolean, stripAnsiSymbols = true, verbose = false) => {
  clipboardy.writeSync(
    [
      `${createJobStateDisplayName(jobStage)} [${createJobStateInfo(jobStage, true).join(', ')}]`,
      ...jobStage.logs.map((log) => {
        const [timestamp, type, message] = log;
        const timestampString = showTimestamps && timestamp ? `[${humanTimestamp(timestamp)}] ` : '';
        const renderedMessage = (): string => {
          switch (type) {
            case 'start:worker':
              return `<START: using thread ${message.threadId} | Allowed to fail: ${typeof message.allowedToFail === 'boolean' ? (message.allowedToFail ? 'True' : 'False') : 'Subcommands'}>`;
            case 'abort':
              return `<ABORT: ${message.reason}>`;
            case 'error':
              return `<ERROR: ${message.errorMessage}>`;
            case 'exit:worker':
              return `<EXIT: ${message.exitCode} | ${humanTimeDuration(message.timeMsWorker)}>`;
            case 'start:command':
              return `$ ${message.parsedCommand} [${createCommandInfo(message)}]`;
            case 'resume:command':
              return `<RESUME ${humanTimeDuration(message.timeMsSuspended)}>`;
            case 'suspend:command':
              return `<SUSPEND>`;
            case 'stdout':
            case 'stderr':
              const updatedMessage = stripAnsiSymbols ? stripVTControlCharacters(message) : message;
              return updatedMessage.trimEnd();
            case 'exit:command':
              return `<EXIT_COMMAND: ${message.exitCodeCommand} | ${humanTimeDuration(message.timeMsCommand)}>`;
            case 'exit:commands':
              return `<EXIT_COMMANDS: ${message.exitCodeCommands} | ${humanTimeDuration(message.timeMsCommands)}>`;
          }
          throw Error('Not yet implemented');
        };
        return `${timestampString}${renderedMessage()}${verbose ? ` ${JSON.stringify(log)}` : ''}`;
      }),
    ].join('\n'),
  );
};
