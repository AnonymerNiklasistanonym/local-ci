import { Spinner } from '@inkjs/ui';
import { Scrollable } from '@oliveryasuna/ink-frame-scroll';
import { Box, Text, useWindowSize } from 'ink';
import { type ReactElement, type ReactNode } from 'react';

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
  title?: string | ReactElement | ReactElement[];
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
  showMaximized: boolean;
  // TODO Measure instead!
  showHelp: boolean;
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
  showMaximized,
  showHelp,
}: TerminalWindowProps) => {
  const { columns } = useWindowSize();

  const titleBar = (
    <Box justifyContent="space-between" flexShrink={0}>
      <Box flexDirection="row" columnGap={2} paddingRight={1} flexShrink={0}>
        <Box flexDirection="row" columnGap={1} flexShrink={0}>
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
      </Box>
      {((info && info.length > 0) || status) && (
        <Box flexDirection="row" columnGap={1} flexShrink={0}>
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
  );
  const divider = <Divider width={showMaximized ? columns : columns - 4} color={color} />;
  const content = (
    <Box flexDirection="column">
      <Scrollable height={showMaximized ? height - 2 : height - 4 + (showHelp ? -1 : 1)} followTail isActive>
        {children}
      </Scrollable>
    </Box>
  );

  return showMaximized ? (
    <Box flexDirection="column" width={columns}>
      {titleBar}
      <Box flexShrink={0}>{instructions}</Box>
      {divider}
      {content}
    </Box>
  ) : (
    <Box flexDirection="column" borderStyle="round" borderColor={color} width={columns} paddingX={1}>
      {titleBar}
      <Box flexShrink={0}>{instructions}</Box>
      {divider}
      {content}
    </Box>
  );
};
