import { stripVTControlCharacters } from 'node:util';

import clipboardy from 'clipboardy';

import { humanTimeDuration } from '#local-ci/core/utils/humanTimeDuration.js';
import { humanTimestamp } from '#local-ci/core/utils/humanTimestamp.js';
import type { ShellInfo, WorkerLog } from '#local-ci/workers/messages/log.js';
import type { JobState } from '#local-ci/workers/states.js';

import { createJobStateDisplayName, createJobStateInfo } from './state/info.js';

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

const workerLogToString = (workerLog: WorkerLog, stripAnsiSymbols = true) => {
  const [_, type, message] = workerLog;
  switch (type) {
    //#region Logs Worker
    case 'abort':
      return `<ABORT: ${message.reason}>`;
    case 'error':
      return `<ERROR: ${message.errorMessage}>`;
    case 'exit':
      return `<EXIT: ${message.exitCode} | ${humanTimeDuration(message.timeMsWorker)}>`;
    case 'resume':
      return `<RESUME ${humanTimeDuration(message.timeMsSuspended)}>`;
    case 'start':
      return `<START: using thread ${message.threadId} | Allowed to fail: ${typeof message.allowedToFail === 'boolean' ? (message.allowedToFail ? 'True' : 'False') : 'Subcommands'}>`;
    case 'stdout':
    case 'stderr':
      const updatedMessage = stripAnsiSymbols ? stripVTControlCharacters(message) : message;
      return updatedMessage.trimEnd();
    case 'suspend':
      return `<SUSPEND>`;
    //#endregion
    //#region Logs Command
    case 'command:exit':
      return `<EXIT_COMMAND: ${message.exitCodeCommand} | ${humanTimeDuration(message.timeMsCommand)}>`;
    case 'commands:exit':
      return `<EXIT_COMMANDS: ${message.exitCodeCommands} | ${humanTimeDuration(message.timeMsCommands)}>`;
    case 'command:start':
      return `$ ${message.parsedCommand} [${createCommandInfo(message)}]`;
    //#endregion
  }
  throw Error('Not yet implemented');
};

export const copyLogs = (jobStage: JobState, showTimestamps: boolean, stripAnsiSymbols = true, verbose = false) => {
  clipboardy.writeSync(
    [
      `${createJobStateDisplayName(jobStage)} [${createJobStateInfo(jobStage, true).join(', ')}]`,
      ...jobStage.logs.map((log) => {
        const [timestamp] = log;
        const timestampString = showTimestamps && timestamp ? `[${humanTimestamp(timestamp)}] ` : '';
        return `${timestampString}${workerLogToString(log, stripAnsiSymbols)}${verbose ? ` ${JSON.stringify(log)}` : ''}`;
      }),
    ].join('\n'),
  );
};
