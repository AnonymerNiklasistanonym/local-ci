import pino, { type LevelWithSilent } from 'pino';

export const createLogger = (
  file?: string,
  logLevelConsole: LevelWithSilent = 'silent',
  logLevelFile: LevelWithSilent = 'silent',
) => {
  const globalLevel = [logLevelConsole, logLevelFile].reduce(
    (lowest, current) => (pino.levels.values[current] < pino.levels.values[lowest] ? current : lowest),
    'silent',
  );
  return pino({
    level: globalLevel,
    transport: {
      targets: [
        // Console output
        {
          level: logLevelConsole,
          options: {
            destination: 2, // 1 STDOUT, 2 STDERR
          },
          target: 'pino-pretty',
        } as const,
        // Optional file output (JSON format)
        ...(file
          ? [
              {
                level: logLevelFile,
                options: { destination: file, mkdir: true },
                target: 'pino/file',
              } as const,
            ]
          : []),
      ],
    },
  });
};
