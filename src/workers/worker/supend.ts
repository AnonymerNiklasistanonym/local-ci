import type { ChildProcess } from 'node:child_process';

// oxlint-disable-next-line typescript/no-redundant-type-constituents typescript/no-explicit-any
let ntsuspend: undefined | any;
if (process.platform === 'win32') {
  ntsuspend = await import('ntsuspend');
}

export const suspend = (child: ChildProcess) => {
  if (process.platform === 'win32') {
    ntsuspend.suspend(child.pid);
  } else {
    child.kill('SIGSTOP');
  }
};

export const resume = (child: ChildProcess) => {
  if (process.platform === 'win32') {
    ntsuspend.resume(child.pid);
  } else {
    child.kill('SIGCONT');
  }
};
