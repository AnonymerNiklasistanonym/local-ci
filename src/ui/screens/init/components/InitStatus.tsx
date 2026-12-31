import { relative } from 'path';
import { cwd } from 'process';

import { Spinner } from '@inkjs/ui';
import { Box, Text } from 'ink';

import pkg from '#root/package.json' with { type: 'json' };

import type { INIT_STATES } from '../helper/state.js';

interface InitStatus {
  exampleConfigPath?: string;
  jsonSchemaPath?: string;
  state: (typeof INIT_STATES)[number];
}

export const InitStatus = ({ exampleConfigPath, jsonSchemaPath, state }: InitStatus) => {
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
