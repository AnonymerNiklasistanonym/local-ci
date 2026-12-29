import { Spinner } from '@inkjs/ui';
import { Scrollable } from '@oliveryasuna/ink-frame-scroll';
import { Box, Text, useWindowSize } from 'ink';
import { type ReactNode } from 'react';

interface DividerProps {
  width: number;
  color?: string;
}

const Divider = ({ width, color = 'gray' }: DividerProps) => {
  const line = '─'.repeat(width);
  return <Text color={color}>{line}</Text>;
};

interface TerminalWindowProps {
  /** The title being displayed on the top left */
  title?: string;
  /** ID before title to identify window */
  id?: string;
  /** Show in progress animation before title/id */
  inProgress?: boolean;
  /** The info being displayed on the top right */
  info?: string[];
  /** Instructions displayed after the title */
  instructions?: ReactNode;
  /** The status being displayed on the top right */
  status?: string | ReactNode;
  /** The color of the window */
  color?: string;
  /** The height of the terminal in the command line (depending on other content shown and the current rows) */
  height: number;
  /** The text (for example logs) to be rendered inside the window */
  children: ReactNode;
}

export const TerminalWindow = ({
  children,
  color = 'green',
  height,
  id,
  info,
  inProgress,
  instructions,
  status,
  title,
}: TerminalWindowProps) => {
  const { columns } = useWindowSize();

  return (
    <Box flexDirection="column" borderStyle="round" borderColor={color} width={columns} paddingX={1}>
      {/* Title bar */}
      <Box justifyContent="space-between">
        <Box flexDirection="row" columnGap={2}>
          <Box flexDirection="row" columnGap={1}>
            {inProgress && <Spinner type="dots14" />}
            {id && (
              <Text bold color="gray">
                {id}
              </Text>
            )}
            <Text bold color={color}>
              {title}
            </Text>
          </Box>
          {instructions}
        </Box>
        {((info && info.length > 0) || status) && (
          <Box flexDirection="row" columnGap={1}>
            {info && info.length > 0 && (
              <Text bold color="gray">
                [{info.join(', ')}]
              </Text>
            )}
            {status && (
              <Text bold color="gray">
                {status}
              </Text>
            )}
          </Box>
        )}
      </Box>
      {/* Separator */}
      <Divider width={columns - 4} color={color} />
      {/* Content */}
      <Box flexDirection="column">
        <Scrollable height={height - 4} followTail>
          {children}
        </Scrollable>
      </Box>
    </Box>
  );
};
