import pino, { type LevelWithSilent } from 'pino';

import { PRODUCTION } from '#local-ci/env.js';

export const createLogger = (file?: string, logLevel: LevelWithSilent = 'silent') => {
  return pino({
    level: logLevel,
    transport: {
      targets: [
        // Console output
        {
          level: 'warn',
          options: { destination: 1 }, // 1 represents STDOUT
          target: PRODUCTION ? 'pino/file' : 'pino-pretty',
        },
        // Optional file output (JSON format)
        ...(file
          ? [
              {
                level: 'debug',
                options: { destination: file, mkdir: true },
                target: 'pino/file',
              },
            ]
          : []),
      ],
    },
  });
};
