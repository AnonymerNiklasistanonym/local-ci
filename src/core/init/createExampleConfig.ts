import { writeFile } from 'fs/promises';

import type { Config } from '#local-ci/core/config/index.js';
import { VARIABLE_POSTFIX, VARIABLE_PREFIX } from '#local-ci/core/config/resolve/resolveVariablesInString.js';

export const createExampleConfig = async (path: string, pathJsonSchema: string) => {
  await writeFile(
    path,
    JSON.stringify(
      {
        $schema: pathJsonSchema,
        name: 'Example Config',
        pipeline: {
          name: 'Example Pipeline',
          stages: [
            {
              jobs: [
                {
                  commands: 'echo Hello',
                  name: 'Hello',
                },
                {
                  commands: [
                    ['echo', 'World'],
                    ['echo', '!'],
                  ],
                  name: 'World',
                },
                {
                  commands: ['echo Welcome', ['echo', `${VARIABLE_PREFIX}YOUR_NAME${VARIABLE_POSTFIX}`]],
                  name: 'Welcome',
                },
              ],
              name: 'Hello',
            },
            {
              jobs: [
                {
                  commands: {
                    default: 'echo Bye!',
                    linux: [['echo', 'Bye Linux!']],
                    win32: [['echo', 'Bye Windows!']],
                  },
                  name: 'Goodbye',
                },
              ],
              name: 'Bye',
            },
          ],
        },
        presets: {
          default: {
            variables: {
              YOUR_NAME: '<Insert your name here>',
            },
          },
        },
      } satisfies Config,
      null,
      2,
    ),
    { encoding: 'utf-8', flag: 'wx' },
  );
};
