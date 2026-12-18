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
import { FilterInfo } from '#local-ci/ui/components/FilterInfo.js';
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
    const logFilePrefix = options.logDir ? resolve(join(options.logDir, `${name}_${getTimeStampHour()}`)) : undefined;
    const logFile = options.logDir ? join(options.logDir, `${name}_${getTimeStampHour()}.log`) : undefined;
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

    // TODO Move this into run so it can be seen while running and during fullscreen
    if (
      (mode === 'run' || mode === 'info') &&
      ((options.also && options.also.length > 0) ||
        (options.skip && options.skip.length > 0) ||
        (options.only && options.only.length > 0))
    ) {
      const filterInfo = renderToString(<FilterInfo {...options} />, {
        columns: process.stdout.columns,
      });
      console.log(filterInfo);
    }

    // Seed the store BEFORE rendering
    useSettingsStore.getState().init({
      verbose: options.verbose,
    });

    let result: CommandReturnValue;
    if (options.fullscreen) {
      const ink = withFullScreen(<App {...options} mode={mode} logger={logger} logFilePrefix={logFilePrefix} />);
      await ink.start();
      result = (await ink.instance.waitUntilExit()) as CommandReturnValue;
    } else {
      const { waitUntilExit } = render(<App {...options} mode={mode} logger={logger} logFilePrefix={logFilePrefix} />);
      result = (await waitUntilExit()) as CommandReturnValue;
    }

    if (typeof result !== 'object' || typeof result.exitCode !== 'number') {
      throw Error(`Unexpected program exit value: ${JSON.stringify(result)}`);
    }
    logger.info({ exitCode: result.exitCode }, 'Program exit');

    if (typeof result === 'object' && result.additionalOutput !== undefined) {
      if (options.verbose) {
        process.stderr.write('Additional output:\n');
      }
      console.log(result.additionalOutput());
    }
    logger.flush();
    process.exit(result.exitCode);
  } catch (err) {
    if (logger) {
      logger.error(err, 'Program crash');
      logger.flush();
    }
    process.exit(-1);
  }
};
