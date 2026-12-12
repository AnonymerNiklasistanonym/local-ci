import type { Commands } from '#local-ci/core/config/pipeline/job/commands.js';

/** Information with which each worker is initalized */
export interface WorkerData {
  jobId: string;
  commands: Commands;
  cwd?: string;
  logFile?: string;
}

export interface WorkerContext {
  signal: AbortSignal;
}
