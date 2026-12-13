type WorkerLogTimestamp = string;

export type WorkerLogStdoutStderr = [WorkerLogTimestamp, 'stdout' | 'stderr', string];
// Include the shell if one was used
export type WorkerLogCmd = [
  WorkerLogTimestamp,
  'command',
  string,
  (
    | {
        file: string;
        args: string[];
        name: string;
      }
    | undefined
  ),
];
type WorkerLogCmdStatus = [WorkerLogTimestamp, 'command:status', { exitCode?: number; error?: string; timeMs: number }];

/** The data structure for logs from the worker */
export type WorkerLog =
  | WorkerLogStdoutStderr
  // Include the shell if one was used
  | WorkerLogCmd
  | WorkerLogCmdStatus;

/** Messages sent from Worker to main thread */
export type WorkerMessage =
  // Worker was started
  | { type: 'start'; jobId: string; threadId: number }
  // A command (of a list of commands) was started
  | { type: 'start:command'; jobId: string; command: string | string[]; indexCommand: number }
  // A command resulted in stdout/stderr output
  | {
      type: 'stdout' | 'stderr';
      jobId: string;
      indexCommand: number;
      log: WorkerLogStdoutStderr;
    }
  | {
      type: 'command';
      jobId: string;
      indexCommand: number;
      log: WorkerLogCmd;
    }
  | {
      type: 'command:status';
      jobId: string;
      indexCommand: number;
      log: WorkerLogCmdStatus;
    }
  // There was an error while running the command
  | { type: 'error'; jobId: string; indexCommand?: number; text: string }
  // A command was executed
  | {
      type: 'done:command';
      jobId: string;
      indexCommand: number;
      progress: number;
      /** The code with which the command terminated */
      code: number;
      /** TODO: Sometimes logs do not seem to be transmitted in time so send all logs again */
      logs: WorkerLog[];
      timeWorkerMs: number;
    }
  // Worker is done
  | {
      type: 'done';
      jobId: string;
      /** The code with which the last command terminated */
      code: number;
      /** TODO: Sometimes logs do not seem to be transmitted in time so send all logs again */
      logs: WorkerLog[];
      timeWorkerMs: number;
    }
  // Worker process exited
  // TODO: Does this make sense?
  | {
      type: 'exit';
      jobId: string;
      /** The code with which the worker terminated */
      code: number;
    };
