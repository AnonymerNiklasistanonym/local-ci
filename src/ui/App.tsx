import { Spinner } from '@inkjs/ui';
import { Box, Text, useApp, useInput } from 'ink';
import type { Logger } from 'pino';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { CommandOptions, CommandReturnValue, Mode } from '#local-ci/cli/index.js';
import type { InternalConfig } from '#local-ci/core/config/index.js';
import { readConfigFile } from '#local-ci/core/config/readConfigFile.js';
import { updateConfig } from '#local-ci/core/config/update/updateConfig.js';
import { SUPPORTED_LANGUAGES } from '#local-ci/i18n/index.js';
import pkg from '#root/package.json' with { type: 'json' };

import { ErrorView } from './screens/error/Error.js';
import { GitHookInstallerView } from './screens/hook/GitHookInstallerView.js';
import { InfoView } from './screens/info/InfoView.js';
import { InitView } from './screens/init/InitView.js';
import { RunView } from './screens/run/RunView.js';
import { useSettingsStore } from './stores/settings.js';

interface AppProps extends CommandOptions {
  mode: Mode;
  logger: Logger;
  logFilePrefix?: string;
}

export interface GenericViewProps {
  config: InternalConfig;
  fullscreen: boolean;
  interactive: CommandOptions['interactive'];
  logFilePrefix?: string;
  logger: Logger;
  preset: string;
  timestamps: boolean;
  verbose?: boolean;
}

export function App({ mode, config: configFile, logger, only, also, skip, ...other }: AppProps) {
  const { i18n } = useTranslation();
  const { exit } = useApp();
  const [error, setError] = useState<Error | undefined>();
  const [config, setConfig] = useState<InternalConfig>();
  const toggleVerbose = useSettingsStore((s) => s.toggleVerbose);

  // This hook keeps the process alive and waits for keystrokes
  useInput((input) => {
    // Press q to exit
    if (input === 'q' && mode !== 'run') {
      logger.debug(`User pressed ${input} to close the program`);
      exit({ exitCode: 0 } satisfies CommandReturnValue);
    }

    // Undocumented: Switch through supported languages
    if (input === 'z') {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      const currentIndex = SUPPORTED_LANGUAGES.indexOf(i18n.language as (typeof SUPPORTED_LANGUAGES)[number]);
      const nextLanguage = SUPPORTED_LANGUAGES[(currentIndex + 1) % SUPPORTED_LANGUAGES.length];

      void i18n.changeLanguage(nextLanguage);
    }

    if (input === 'v') toggleVerbose();
  });

  useEffect(() => {
    logger.debug({ configFile }, 'read config file');
    readConfigFile(configFile)
      .then((readConfig) => {
        logger.debug({ readConfig }, 'read config file: success');
        const internalConfig = updateConfig({
          cliFilter: {
            also,
            only,
            skip,
          },
          config: readConfig,
          configFile,
          presetName: other.preset,
        });
        logger.debug({ internalConfig }, 'updated read config file for internal use');
        setConfig(internalConfig);
      })
      .catch((err) => {
        logger.error(err, 'read config file: failure');
        setError(err);
      });
  }, [also, configFile, logger, only, other.preset, skip]);

  if (error) {
    return <ErrorView error={error} fullscreen={other.fullscreen} />;
  }

  if (mode === 'init') {
    return <InitView logger={logger} {...other} />;
  }

  if (mode === 'hooks') {
    return <GitHookInstallerView configFile={configFile} logger={logger} {...other} />;
  }

  if (config) {
    if (mode === 'info') {
      return <InfoView config={config} logger={logger} {...other} />;
    }
    if (mode === 'run') {
      return <RunView config={config} logger={logger} {...other} />;
    }
  }

  return (
    <Box flexDirection="column" padding={1}>
      {config !== undefined && <Spinner label={`Loading ${pkg.name} config from '${configFile}'...`} />}
      <Box flexDirection="row" paddingTop={1}>
        <Text dimColor>Press "q" to exit</Text>
      </Box>
    </Box>
  );
}
