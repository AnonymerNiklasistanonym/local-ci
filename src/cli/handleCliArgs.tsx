import { mkdir } from 'fs/promises';
import { join, resolve } from 'path';
import { pathToFileURL } from 'url';

import { withFullScreen } from 'fullscreen-ink';
import { render, renderToString } from 'ink';
import type { Logger } from 'pino';

import { name } from '#local-ci/core/info/index.js';
import { createLogger } from '#local-ci/core/logger/index.js';
import { getTimeStampHour } from '#local-ci/core/utils/fileTimeStamp.js';
import { PRODUCTION } from '#local-ci/env.js';
import { initI18n } from '#local-ci/i18n/index.js';
import { App } from '#local-ci/ui/App.js';
import { ErrorRender } from '#local-ci/ui/components/ErrorRender.js';
import { useSettingsStore } from '#local-ci/ui/stores/settings.js';
import pkg from '#root/package.json' with { type: 'json' };

import type { CommandOptions, CommandReturnValue, Mode } from './index.js';

// fallow-ignore-next-line complexity
export const handleCliArgs = async (mode: Mode, options: CommandOptions) => {
  let logger: Logger | undefined = undefined;

  try {
    if (options.logDir) {
      await mkdir(options.logDir, { recursive: true });
    }
    const logId = `${name}_${getTimeStampHour()}`;
    const logFilePrefix = options.logDir ? resolve(join(options.logDir, logId)) : undefined;
    const logFile = options.logDir ? join(options.logDir, `${logId}.log`) : undefined;
    logger = createLogger(
      logFile,
      options.fullscreen ? 'silent' : options.logLevelConsole,
      options.logDir ? options.logLevelFile : 'silent',
    );

    if (options.verbose) {
      process.stderr.write(`${pkg.name} v${pkg.version}${PRODUCTION ? '' : ' [dev build]'}\n`);
      if (logFile) {
        process.stderr.write(`Logs: ${pathToFileURL(resolve(logFile)).href}\n`);
      }
      if (options.interactive) {
        process.stderr.write(
          `Stay interactive if the pipeline has finished${typeof options.interactive === 'string' ? ` with ${options.interactive}s` : ''}\n`,
        );
      }
    }

    await initI18n(options.language);

    // Seed the store BEFORE rendering
    useSettingsStore.getState().init({
      verbose: options.verbose,
    });

    let result: CommandReturnValue;
    if (options.fullscreen) {
      const ink = withFullScreen(<App {...options} mode={mode} logger={logger} logFilePrefix={logFilePrefix} />);
      await ink.start();
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      result = (await ink.instance.waitUntilExit()) as CommandReturnValue;
    } else {
      const { waitUntilExit } = render(<App {...options} mode={mode} logger={logger} logFilePrefix={logFilePrefix} />);
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      result = (await waitUntilExit()) as CommandReturnValue;
    }

    if (typeof result !== 'object' || !('error' in result || 'exitCode' in result)) {
      throw Error(`Unexpected program exit value: ${JSON.stringify(result)}`);
    }

    const additionalOutput =
      'error' in result && result.error instanceof Error
        ? renderToString(<ErrorRender error={result.error} />, { columns: process.stdout.columns })
        : 'exitCode' in result && result.additionalOutput !== undefined
          ? result.additionalOutput()
          : '';
    if (additionalOutput.length > 0) {
      if (options.verbose) {
        process.stderr.write('Error message:\n');
      }
      // oxlint-disable-next-line no-console
      console.log(additionalOutput);
    }

    logger.flush();

    if ('exitCode' in result && typeof result.exitCode === 'number') {
      process.exit(result.exitCode);
    } else {
      process.exit(1);
    }
  } catch (err) {
    if (logger) {
      logger.error(err, 'Program crash');
      logger.flush();
    }
    process.exit(-1);
  }
};
