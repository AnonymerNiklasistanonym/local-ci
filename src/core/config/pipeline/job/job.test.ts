import { describe, it } from 'vite-plus/test';

import { assertValid } from '../../utils.test.js';
import { JobT, type Job } from './job.js';

describe('Job', () => {
  it('should accept a job with a platform record in commands', () => {
    assertValid(JobT, {
      commands: [],
    } satisfies Job);
    assertValid(JobT, {
      commands: ['echo "Hello World!"'],
    } satisfies Job);
    assertValid(JobT, {
      commands: ['echo', 'Hello World!'],
    } satisfies Job);
    assertValid(JobT, {
      commands: {
        win32: ['echo "Hello World!"'],
      },
    } satisfies Job);
    assertValid(JobT, {
      commands: {
        default: [
          ['npm', 'run', 'test'],
          ['sleep', '10'],
        ],
        win32: [['npm', 'run', 'test'], { run: 'Start-Sleep -Seconds 10', shell: 'pwsh' }],
      },
    } satisfies Job);
  });
});
