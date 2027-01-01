import type { PipelineState, WorkerStatus } from '../../workers/states.js';

export const statusIcon: Record<WorkerStatus, string> = {
  abort: '⊘',
  created: '+',
  error: '✗',
  running: '⟳',
  success: '✓',
  suspended: '⏸',
  warning: '!',
} as const;

export const statusColor: Record<WorkerStatus | NonNullable<PipelineState>, string> = {
  abort: 'cyan',
  created: 'gray',
  error: 'red',
  fail: 'red',
  running: 'blue',
  skipped: 'black',
  success: 'green',
  suspended: 'magenta',
  warning: 'yellow',
} as const;
