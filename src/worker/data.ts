/** Information with which each worker is initalized */
export interface WorkerData {
  jobId: string;
  commands: (string | string[])[];
  cwd?: string;
  logFile?: string;
}

export interface WorkerContext {
  signal: AbortSignal;
}
