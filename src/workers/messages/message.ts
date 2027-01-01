import type { WorkerLog } from './log.js';

type WorkerLogOf<K extends WorkerLog[1]> = Extract<WorkerLog, [unknown, K, ...unknown[]]>;

type JobScoped = { jobId: string };
type CommandScoped = JobScoped & {};

export type WorkerMessage =
  | (CommandScoped & {
      type: 'command:start';
      log: WorkerLogOf<'command:start'>;
    })
  | (JobScoped & { type: 'start'; log: WorkerLogOf<'start'> })
  | (CommandScoped & {
      type: 'stdout' | 'stderr';
      log: WorkerLogOf<'stdout' | 'stderr'>;
    })
  | (CommandScoped & {
      type: 'command:exit';
      log: WorkerLogOf<'command:exit'>;
    })
  | (JobScoped & {
      type: 'commands:exit';
      log: WorkerLogOf<'commands:exit'>;
    })
  | (JobScoped & { type: 'exit'; log: WorkerLogOf<'exit'> })
  | (JobScoped & {
      type: 'resume';
      log: WorkerLogOf<'resume'>;
    })
  | (JobScoped & {
      type: 'suspend';
      log: WorkerLogOf<'suspend'>;
    })
  | (JobScoped & {
      type: 'abort';
      log: WorkerLogOf<'abort'>;
    })
  | (JobScoped & {
      type: 'error';
      log: WorkerLogOf<'error'>;
    });
//#endregion
