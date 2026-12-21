import type { Commands } from '#local-ci/core/config/pipeline/job/commands.js';
import type { Shells } from '#local-ci/core/config/preset/shells.js';

/** Information with which each worker is initalized */
export interface WorkerData {
  /** Unique job ID */
  jobId: string;
  /** The commands that should be executed */
  commands: Commands;
  /** How big should the output be */
  columns?: number;
  /** The working directory in which the commands should be executed */
  cwd?: string;
  /** The log file prefix (if a log file should be created) */
  logFile?: string;
  /** If a command fails execute subsequent commands anyways */
  allowedToFail?: boolean | 'subcommands';
  /** All available shells */
  shells?: Shells;
  /** [Windows workaround] Atomic lock for spawn calls (stores the owning thread ID) */
  spawnLockBuffer?: SharedArrayBuffer;
}

export interface WorkerContext {
  signal: AbortSignal;
}
