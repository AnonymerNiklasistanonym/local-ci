type Timestamp = string;

export type CustomShellInfo = {
  name: string;
  file: string;
  flag?: string;
  args?: string[];
};

export type ShellInfo = {
  file: string;
  args: string[];
  shell: boolean;
  customShell?: CustomShellInfo;
  parsedCommand: string;
  env: NodeJS.ProcessEnv;
  cwd: string;
  commands: number;
  commandsIndex: number;
};

export type WorkerLog =
  | [Timestamp, 'stdout', string]
  | [Timestamp, 'stderr', string]
  | [Timestamp, 'abort', { reason?: string }]
  | [Timestamp, 'start:worker', { threadId: number; allowedToFail?: boolean | 'subcommands' }]
  | [Timestamp, 'exit:worker', { exitCode: number; timeMsWorker: number }]
  | [Timestamp, 'error', { errorMessage: string }]
  | [Timestamp, 'start:command', ShellInfo]
  | [Timestamp, 'resume:command', { timeMsSuspended: number }]
  | [Timestamp, 'suspend:command', {}]
  | [
      Timestamp,
      'exit:command',
      { exitCodeCommand: number; timeMsCommand: number; progress: number; allowedToFail?: boolean | 'subcommands' },
    ]
  | [Timestamp, 'exit:commands', { exitCodeCommands: number; timeMsCommands: number }];

export type WorkerLogKind = WorkerLog[1];
export type WorkerLogOf<K extends WorkerLogKind> = Extract<WorkerLog, [Timestamp, K, ...unknown[]]>;

type JobScoped = { jobId: string };
type CommandScoped = JobScoped & {};

//#region Worker Message
export type WorkerStartMessage = JobScoped & { type: 'start:worker'; log: WorkerLogOf<'start:worker'> };

export type WorkerExitMessage = JobScoped & { type: 'exit:worker'; log: WorkerLogOf<'exit:worker'> };
//#endregion

//#region Command Message
export type StartCommandMessage = CommandScoped & {
  type: 'start:command';
  log: WorkerLogOf<'start:command'>;
};

export type CommandOutputMessage = CommandScoped & {
  type: 'stdout' | 'stderr';
  log: WorkerLogOf<'stdout' | 'stderr'>;
};

export type ExitCommandMessage = CommandScoped & {
  type: 'exit:command';
  log: WorkerLogOf<'exit:command'>;
};
//#endregion

//#region Commands Message
export type ExitCommandsMessage = JobScoped & {
  type: 'exit:commands';
  log: WorkerLogOf<'exit:commands'>;
};

export type WorkerResumeMessage = JobScoped & {
  type: 'resume';
  log: WorkerLogOf<'resume:command'>;
};

export type WorkerSuspendMessage = JobScoped & {
  type: 'suspend';
  log: WorkerLogOf<'suspend:command'>;
};

export type WorkerAbortMessage = JobScoped & {
  type: 'abort';
  log: WorkerLogOf<'abort'>;
};

export type WorkerErrorMessage = JobScoped & {
  type: 'error';
  log: WorkerLogOf<'error'>;
};
//#endregion

//#region Union
export type WorkerMessage =
  | WorkerStartMessage
  | StartCommandMessage
  | CommandOutputMessage
  | ExitCommandMessage
  | ExitCommandsMessage
  | WorkerExitMessage
  | WorkerResumeMessage
  | WorkerSuspendMessage
  | WorkerAbortMessage
  | WorkerErrorMessage;
//#endregion
