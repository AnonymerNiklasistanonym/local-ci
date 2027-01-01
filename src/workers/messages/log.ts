type Timestamp = string;

type CustomShellInfo = {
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
  | [Timestamp, 'start', { threadId: number; allowedToFail?: boolean | 'subcommands' }]
  | [Timestamp, 'exit', { exitCode: number; timeMsWorker: number }]
  | [Timestamp, 'error', { errorMessage: string }]
  | [Timestamp, 'resume', { timeMsSuspended: number }]
  | [Timestamp, 'suspend', {}]
  | [
      Timestamp,
      'command:exit',
      { exitCodeCommand: number; timeMsCommand: number; progress: number; allowedToFail?: boolean | 'subcommands' },
    ]
  | [Timestamp, 'command:start', ShellInfo]
  | [Timestamp, 'commands:exit', { exitCodeCommands: number; timeMsCommands: number }];
