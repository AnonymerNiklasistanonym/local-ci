import { Box, Text } from 'ink';

import { humanTimeDuration } from '#local-ci/core/utils/humanTimeDuration.js';
import { HUMAN_TIMESTAMP_LENGTH, humanTimestamp } from '#local-ci/core/utils/humanTimestamp.js';
import type { WorkerLog } from '#local-ci/workers/messages.js';

interface RunJobLogProps {
  log: WorkerLog;
  showTimestamps?: boolean;
}

export const RunJobLog = ({ log: [timestamp, type, message], showTimestamps }: RunJobLogProps) => {
  const timestampPrefix = showTimestamps ? (
    <Text color="gray" dimColor>
      {timestamp ? humanTimestamp(timestamp) : ' '.repeat(HUMAN_TIMESTAMP_LENGTH)}{' '}
    </Text>
  ) : null;

  return type === 'command' ? (
    <Box>
      {timestampPrefix}
      <Text color="gray" bold>
        $ {message}
      </Text>
    </Box>
  ) : type === 'command:status' ? (
    <Box>
      {timestampPrefix}
      <Text color="gray" dimColor>
        {`[${[message.error && `ERROR(${message.error})`, message.exitCode, humanTimeDuration(message.timeMs)]
          .filter((a): a is string => Boolean(a))
          .join(', ')}]`}
      </Text>
    </Box>
  ) : (
    <Box>
      {timestampPrefix}
      <Text color={type === 'stderr' ? 'yellow' : undefined}>{message.trimEnd()}</Text>
    </Box>
  );
};
