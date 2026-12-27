import { spawn, type ChildProcess, type StdioOptions } from 'child_process';
import { threadId } from 'worker_threads';

/**
 * Capture output without input: The index corresponds to the child process's standard streams:
 * - 0: stdin (ignore = Child receives no input)
 * - 1: stdout (pipe = Capture standard output)
 * - 2: stderr (pipe = Capture error output)
 */
const stdio: StdioOptions = ['ignore', 'pipe', 'pipe'] as const;

interface SpawnChildProcess {
  spawnLockBuffer?: SharedArrayBuffer;
  file: string;
  args: string[];
  cwd?: string;
  env: NodeJS.ProcessEnv;
  shell: boolean;
}

export const spawnChildProcess = ({
  spawnLockBuffer,
  file,
  args,
  cwd,
  env,
  shell,
}: SpawnChildProcess): ChildProcess => {
  /** On Windows lock spawn calls so they do not depend on each other for some reason */
  const spawnLock = spawnLockBuffer ? new Int32Array(spawnLockBuffer) : undefined;

  if (spawnLock) {
    // If on windows and spawn lock exists guard the spawning of child processes
    let owner = Atomics.compareExchange(spawnLock, 0, 0, threadId);
    while (owner !== 0) {
      Atomics.wait(spawnLock, 0, owner);
      owner = Atomics.compareExchange(spawnLock, 0, 0, threadId);
    }
    try {
      return spawn(file, args, {
        cwd,
        env,
        shell,
        stdio,
      });
    } finally {
      if (spawnLock) {
        Atomics.store(spawnLock, 0, 0);
        Atomics.notify(spawnLock, 0);
      }
    }
  } else {
    return spawn(file, args, {
      cwd,
      env,
      shell,
      stdio,
    });
  }
};
