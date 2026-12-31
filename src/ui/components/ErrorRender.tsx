import { Box, Text } from 'ink';
import { useMemo } from 'react';

import { ConfigError } from '#local-ci/core/config/error/configError.js';
import pkg from '#root/package.json' with { type: 'json' };

interface ErrorRenderProps {
  error: Error | ConfigError;
}

export function ErrorRender({ error }: ErrorRenderProps) {
  const errorStack = useMemo(() => {
    const stacks: string[] = [];
    let current: unknown = error;
    let i = 0;
    while (current instanceof Error) {
      if (i === 0 && current.stack) {
        // Ignore the first error name/message since this is already the header
        stacks.push(current.stack.split('\n').slice(1).join('\n'));
      } else {
        const stack = current.stack
          ? `${current.name}: ${current.message}\n${current.stack.split('\n').slice(1).join('\n')}`
          : `${current.name}: ${current.message}`;
        stacks.push(stack);
      }
      current = (current as { cause?: unknown }).cause;
      i++;
    }
    return stacks;
  }, [error]);

  const errorStackComponent = errorStack.map((stack, i) => (
    <Box key={i} flexDirection="column">
      {i > 0 && (
        <Text dimColor bold>
          Caused by ({i}):
        </Text>
      )}
      <Text dimColor>{stack}</Text>
    </Box>
  ));

  const header =
    error instanceof Error ? (
      <Text color="red" bold>
        {error.name}: {error.message}
      </Text>
    ) : (
      <Text color="red">Unexpected error: {String(error)}</Text>
    );

  return (
    <Box flexDirection="column">
      {header}
      {error instanceof ConfigError && (
        <>
          <Box padding={1}>
            <Text color="blue">Config file: {error.path}</Text>
          </Box>
          {error.jsoncParseErrors?.map((e) => (
            <Text key={e.errorName + e.line + e.content} color={'yellow'} dimColor>
              {'  '}• {e.errorName} at line {e.line}: '{e.content}' (position: {e.column}, length: {e.length})
            </Text>
          ))}
          {error.jsoncParseErrors && error.jsoncParseErrors?.length > 0 && <Box marginTop={1} />}
          {error.typeboxValidationErrors?.map((e) => (
            <Text key={e.instancePath + e.message + e.schemaPath} color={'yellow'} dimColor>
              {'  '}• {e.instancePath || '(root)'}({e.keyword}): {e.message} (rule: {e.schemaPath})
            </Text>
          ))}
          {error.typeboxValidationErrors && error.typeboxValidationErrors?.length > 0 && <Box marginTop={1} />}{' '}
        </>
      )}
      {errorStackComponent}
      <Box paddingTop={1}>
        <Text>
          {pkg.name} (v{pkg.version})
        </Text>
      </Box>
    </Box>
  );
}
