import type { WorkerStatus } from '../../workers/states.js';

export const statusIcon: Record<WorkerStatus, string> = {
  abort: '⊘',
  created: '+',
  error: '✗',
  running: '⟳',
  success: '✓',
  warning: '!',
} as const;

export const statusColor: Record<WorkerStatus, string> = {
  abort: 'cyan',
  created: 'gray',
  error: 'red',
  running: 'blue',
  success: 'green',
  warning: 'yellow',
} as const;
