import { Box, Text, useWindowSize } from 'ink';

interface LineProps {
  label: string;
  labelColor?: string;
  prefix?: string;
  prefixColor?: string;
  suffix?: string;
  suffixColor?: string;
}

export const LineWithLabel = ({ label, labelColor, prefix, prefixColor, suffix, suffixColor }: LineProps) => {
  const { columns } = useWindowSize();

  const prefixText = prefix ? `${prefix} ` : '';
  const suffixText = suffix ? ` ${suffix}` : '';
  const labelText = `[${label}]`;
  const remaining = columns - labelText.length - prefixText.length - suffixText.length;

  if (remaining <= 0) {
    // Not enough room for the label; fall back to a plain line
    return (
      <Box flexDirection="column">
        <Text dimColor>{'─'.repeat(columns)}</Text>
      </Box>
    );
  }

  const left = Math.floor(remaining / 2);
  const right = remaining - left;

  return (
    <Box flexDirection="row">
      {prefixText && <Text color={prefixColor}>{prefixText}</Text>}
      <Text dimColor>{'─'.repeat(left)}</Text>
      <Text color={labelColor}>{labelText}</Text>
      <Text dimColor>{'─'.repeat(right)}</Text>
      {suffixText && <Text color={suffixColor}>{suffixText}</Text>}
    </Box>
  );
};
