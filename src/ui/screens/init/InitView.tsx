import { join } from 'path';
import { cwd } from 'process';

import { renderToString, useApp } from 'ink';
import { useEffect, useState } from 'react';

import type { CommandReturnValue } from '#local-ci/cli/index.js';
import { name } from '#local-ci/core/info/index.js';
import { createExampleConfig } from '#local-ci/core/init/createExampleConfig.js';
import { createJsonSchema } from '#local-ci/core/init/createJsonSchema.js';
import type { GenericViewProps } from '#local-ci/ui/App.js';

import { InitStatus } from './components/InitStatus.js';
import type { INIT_STATES } from './helper/state.js';

interface InitViewProps extends Omit<GenericViewProps, 'config' | 'presetName'> {}

export const InitView = ({ fullscreen, logger }: InitViewProps) => {
  const [state, setState] = useState<(typeof INIT_STATES)[number]>('create_config');
  const [exampleConfigPath, setExampleConfigPath] = useState<string | undefined>();
  const [jsonSchemaPath, setJsonSchemaPath] = useState<string | undefined>();
  const { exit } = useApp();

  useEffect(() => {
    // TODO Prevent duplicated execution for now -> switch to reducer in the future?
    let cancelled = false;

    (async () => {
      try {
        if (state === 'create_config') {
          logger.debug('create_config');
          const pathExampleConfig = join(cwd(), `.${name}.example.json`);
          await createExampleConfig(pathExampleConfig, join('.', `${name}.schema.json`));
          if (cancelled) return;
          setExampleConfigPath(pathExampleConfig);
          setState('create_config_schema');
        } else if (state === 'create_config_schema') {
          logger.debug('create_config_schema');
          const pathJsonSchema = join(cwd(), `${name}.schema.json`);
          await createJsonSchema(pathJsonSchema);
          if (cancelled) return;
          setJsonSchemaPath(pathJsonSchema);
          setState('exit');
        }
      } catch (err) {
        logger.error(err);
        if (err instanceof Error && 'code' in err && err.code === 'EEXIST') {
          exit({ error: new Error('Example file already exists', { cause: err }) } satisfies CommandReturnValue);
        }
        exit({ error: err instanceof Error ? err : new Error(JSON.stringify(err)) } satisfies CommandReturnValue);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [exit, logger, state]);

  useEffect(() => {
    if (state !== 'exit') return;

    logger.debug('exit');
    const additionalOutput = fullscreen
      ? () =>
          renderToString(
            <InitStatus exampleConfigPath={exampleConfigPath} jsonSchemaPath={jsonSchemaPath} state={state} />,
            { columns: process.stdout.columns },
          )
      : undefined;

    exit({ additionalOutput, exitCode: 0 } satisfies CommandReturnValue);
  }, [state, exampleConfigPath, jsonSchemaPath, fullscreen, logger, exit]);

  if (state !== 'exit') return null;

  // Move this into a component to reuse it in additionalOutput
  return <InitStatus exampleConfigPath={exampleConfigPath} jsonSchemaPath={jsonSchemaPath} state={state} />;
};
