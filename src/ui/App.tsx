import { Spinner } from '@inkjs/ui';
import { Box, Text, renderToString, useApp, useInput } from 'ink';
import type { Logger } from 'pino';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { CommandOptions, CommandReturnValue, Mode } from '#local-ci/cli/index.js';
import type { InternalConfig } from '#local-ci/core/config/index.js';
import { readConfigFile } from '#local-ci/core/config/readConfigFile.js';
import { updateConfigFile } from '#local-ci/core/config/updateConfig.js';
import { name } from '#local-ci/core/info/index.js';
import { SUPPORTED_LANGUAGES } from '#local-ci/i18n/index.js';
import type { PipelineState } from '#local-ci/workers/states.js';
import pkg from '#root/package.json' with { type: 'json' };

import { ManualExit } from './components/ManualExit.js';
import { ErrorView } from './screens/error/Error.js';
import { GitHookInstallerView } from './screens/hook/GitHookInstallerView.js';
import { InfoView } from './screens/info/InfoView.js';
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
  interactive: boolean | 'error' | 'warning';
  logFilePrefix?: string;
  logger: Logger;
  presetName: string;
  timestamps: boolean;
  verbose?: boolean;
}

export function App({ mode, config: configFile = `.${name}.json`, logger, only, also, skip, ...other }: AppProps) {
  const { t, i18n } = useTranslation();
  const { exit } = useApp();
  const [pipelineState, setPipelineState] = useState<PipelineState>();
  const [error, setError] = useState<Error | undefined>();
  const [config, setConfig] = useState<InternalConfig>();
  const toggleVerbose = useSettingsStore((s) => s.toggleVerbose);

  // This hook keeps the process alive and waits for keystrokes
  useInput((input) => {
    // Press q to exit
    if (input === 'q') {
      logger.debug(`User pressed ${input} to close the program`);
      if (mode !== 'run') {
        exit({ exitCode: 0 } satisfies CommandReturnValue);
      }
      // Close with error in case this is part of a git hook
      const additionalOutput = () =>
        renderToString(
          <ManualExit exitCode={1} message={t('message-pipeline-manual-exit')} pipelineState={pipelineState} />,
          {
            columns: process.stdout.columns,
          },
        );
      exit({ additionalOutput, exitCode: 1 } satisfies CommandReturnValue);
    }

    // Undocumented
    if (input === 'z') {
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
        const internalConfig = updateConfigFile(
          readConfig,
          configFile,
          {
            also,
            only,
            skip,
          },
          other.preset,
        );
        logger.debug({ internalConfig }, 'updated read config file for internal use');
        setConfig(internalConfig);
      })
      .catch((err) => {
        logger.error(err, 'read config file: failure');
        setError(err);
      });
  }, [also, configFile, logger, only, other.preset, skip]);

  if (error !== undefined) {
    return <ErrorView error={error} />;
  }

  if (config) {
    if (mode === 'info') {
      return <InfoView config={config} logger={logger} presetName={other.preset} {...other} />;
    }
    if (mode === 'run') {
      return (
        <RunView
          config={config}
          logger={logger}
          presetName={other.preset}
          setPipelineState={setPipelineState}
          {...other}
        />
      );
    }
  }

  if (mode === 'hooks') {
    return <GitHookInstallerView configFile={configFile} logger={logger} presetName={other.preset} {...other} />;
  }

  return (
    <Box flexDirection="column" padding={1}>
      <Spinner label={`Loading ${pkg.name} config from '${configFile}'...`} />
      <Box flexDirection="row" paddingTop={1}>
        <Text dimColor>Press "q" to exit</Text>
      </Box>
    </Box>
  );
}
