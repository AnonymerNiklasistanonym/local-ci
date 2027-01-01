import type { WorkerLog } from './messages/log.js';

/** Tracked status of a command/job or a stage (warning means it failed but was allowed to) */
export type WorkerStatus = 'created' | 'suspended' | 'running' | 'success' | 'warning' | 'error' | 'abort';

interface WorkerState {
  /** Unique ID of the worker */
  id: string;
  /** Current status of the worker */
  status: WorkerStatus;
  /** Optional name */
  name?: string;
  /* Optional time the worker needed to complete the job/stage */
  timeWorkerMs?: number;
}

/** Messages sent from Worker to main thread */
export interface JobState extends WorkerState {
  /** Combined logs */
  logs: WorkerLog[];
  /** How many commands were already run */
  progress: number;
  /** Current/Final exit code */
  exitCode?: number;
  /** Time when the job was started */
  startTimeMs?: number;
  /** Date when the job was started */
  startDate?: number;
}

/** Messages sent from Worker to main thread */
export interface StageState extends WorkerState {
  /** How many jobs were already run */
  progress: number;
  /** Time when the stage was started */
  startTimeMs?: number;
  /** Date when the stage was started */
  startDate?: number;
}

export type PipelineState =
  | 'created'
  | 'abort'
  | 'error'
  | 'fail'
  | 'running'
  | 'skipped'
  | 'success'
  | 'suspended'
  | 'warning';
