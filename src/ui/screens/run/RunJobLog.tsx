import { Badge } from '@inkjs/ui';
import { Box, Text } from 'ink';

import { humanTimeDuration } from '#local-ci/core/utils/humanTimeDuration.js';
import { humanTimestamp } from '#local-ci/core/utils/humanTimestamp.js';
import type { WorkerLog } from '#local-ci/workers/messages.js';

interface RunJobLogProps {
  log: WorkerLog;
  showTimestamps?: boolean;
}

export const RunJobLog = ({ log: [timestamp, type, message, shell], showTimestamps }: RunJobLogProps) => {
  const timestampPrefix = showTimestamps ? (
    <Text color="gray" dimColor>
      {humanTimestamp(timestamp)}
    </Text>
  ) : null;

  return type === 'command' ? (
    <Box gap={1}>
      {timestampPrefix}
      <Text color="gray" bold>
        $ {message}
      </Text>
      {shell && <Badge color="blue">{shell.name}</Badge>}
      {shell && (
        <Text color="gray" dimColor>
          ({shell.file} {shell.args.join(' ')})
        </Text>
      )}
    </Box>
  ) : type === 'command:status' ? (
    <Box gap={1}>
      {timestampPrefix}
      {message.exitCode !== undefined && message.exitCode !== 0 && <Badge color={'red'}>{message.exitCode}</Badge>}
      <Text color="gray" dimColor>
        {`[${[message.error && `ERROR(${message.error})`, humanTimeDuration(message.timeMs)]
          .filter(Boolean)
          .join(', ')}]`}
      </Text>
    </Box>
  ) : type === 'abort' ? (
    <Box gap={1}>
      {timestampPrefix}
      <Badge color="cyan">ABORT{typeof message.reason === 'string' ? `: ${message.reason}` : ''}</Badge>
    </Box>
  ) : type === 'exit' ? (
    <Box gap={1}>
      {timestampPrefix}
      <Badge color="black">EXIT: {message.exitCode}</Badge>
    </Box>
  ) : (
    <Box gap={1}>
      {timestampPrefix}
      <Text color={type === 'stderr' ? 'yellow' : undefined}>{message.trimEnd()}</Text>
    </Box>
  );
};
