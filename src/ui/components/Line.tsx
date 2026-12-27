import { Box, Text, useWindowSize } from 'ink';

export const Line = () => {
  const { columns } = useWindowSize();
  return (
    <Box flexDirection="column">
      <Text dimColor>{'─'.repeat(columns)}</Text>
    </Box>
  );
};
