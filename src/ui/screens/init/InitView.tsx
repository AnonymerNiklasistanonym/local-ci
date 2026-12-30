import { join, relative } from 'path';
import { cwd } from 'process';

import { Spinner } from '@inkjs/ui';
import { Box, renderToString, Text, useApp } from 'ink';
import { useEffect, useState } from 'react';

import type { CommandReturnValue } from '#local-ci/cli/index.js';
import { name } from '#local-ci/core/info/index.js';
import { createExampleConfig } from '#local-ci/core/init/createExampleConfig.js';
import { createJsonSchema } from '#local-ci/core/init/createJsonSchema.js';
import type { GenericViewProps } from '#local-ci/ui/App.js';
import pkg from '#root/package.json' with { type: 'json' };

interface InitViewProps extends Omit<GenericViewProps, 'config' | 'presetName'> {}

const STATES = ['create_config', 'create_config_schema', 'exit'] as const;

export const InitView = ({ fullscreen, logger }: InitViewProps) => {
  const [state, setState] = useState<(typeof STATES)[number]>('create_config');
  const [exampleConfigPath, setExampleConfigPath] = useState<string | undefined>();
  const [jsonSchemaPath, setJsonSchemaPath] = useState<string | undefined>();
  const { exit } = useApp();

  useEffect(() => {
    (async () => {
      if (state === 'create_config') {
        logger.debug('create_config');
        // TODO Handle file already existing
        const pathExampleConfig = join(cwd(), `.${name}.example.json`);
        await createExampleConfig(pathExampleConfig, join('.', `${name}.schema.json`));
        setExampleConfigPath(pathExampleConfig);
        setState('create_config_schema');
      } else if (state === 'create_config_schema') {
        logger.debug('create_config_schema');
        // TODO Handle file already existing
        const pathJsonSchema = join(cwd(), `${name}.schema.json`);
        await createJsonSchema(pathJsonSchema);
        setJsonSchemaPath(pathJsonSchema);
        setState('exit');
      } else if (state === 'exit') {
        logger.debug('exit');
        exit({
          // TODO For fullscreen print final status here
          additionalOutput: fullscreen
            ? () => renderToString(<Text>TODO</Text>, { columns: process.stdout.columns })
            : undefined,
          exitCode: 0,
        } satisfies CommandReturnValue);
      }
    })();
  }, [exit, fullscreen, logger, state]);

  // Move this into a component to reuse it in additionalOutput
  return (
    <Box flexDirection="column">
      {exampleConfigPath && <Text>Created example config: {exampleConfigPath}</Text>}
      {jsonSchemaPath && <Text>Created JSON schema: {jsonSchemaPath}</Text>}
      {exampleConfigPath && jsonSchemaPath && (
        <Box flexDirection="row" gap={1}>
          <Text color={'blue'} bold>
            Run:
          </Text>
          <Text>
            npx {pkg.name}
            {pkg.version.includes('beta') ? '@beta' : ''} --config {relative(cwd(), exampleConfigPath)} --fullscreen
            --interactive
          </Text>
        </Box>
      )}
      {state === 'create_config' && (
        <Box flexDirection="column">
          <Spinner label={`Create Config`} />
        </Box>
      )}
      {state === 'create_config_schema' && (
        <Box flexDirection="column">
          <Spinner label={`Create Config Schema`} />
        </Box>
      )}
    </Box>
  );
};
