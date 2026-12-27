import { appendFile } from 'fs/promises';
import { threadId } from 'worker_threads';

export const logToFile = async (logFile: string, tag: string, extra?: unknown) => {
  const line =
    `[${new Date().toISOString()}] [thread ${threadId}] [pid ${process.pid}] ${tag}` +
    (extra !== undefined ? ` ${JSON.stringify(extra)}` : '') +
    '\n';
  try {
    await appendFile(logFile, line);
  } catch {
    // don't let logging errors stop the worker
  }
};
