import { Box, Text, useWindowSize } from 'ink';
import { Fragment } from 'react/jsx-runtime';

import { humanTimeDuration } from '#local-ci/core/utils/humanTimeDuration.js';
import { ElapsedTime } from '#local-ci/ui/components/ElapsedTime.js';
import { TerminalWindow } from '#local-ci/ui/components/TerminalWindow.js';
import { statusColor, statusIcon } from '#local-ci/ui/constants/status.js';
import type { JobState } from '#local-ci/workers/states.js';

import { InstructionsTerminal } from './components/InstructionsTerminal.js';
import { RunJobLog } from './RunJobLog.js';

interface RunJobDetailsProps {
  /** The current height of the view in order to maximize the terminal scroll window inside it */
  heightView: number;
  heightOffset: number;
  activeJob: JobState;
  showTimestamps: boolean;
  showMaximized: boolean;
  showHelp: boolean;
}

export const RunJobDetails = ({
  activeJob,
  heightOffset,
  heightView,
  showTimestamps,
  showMaximized,
  showHelp,
}: RunJobDetailsProps) => {
  const { rows } = useWindowSize();
  return (
    <Box flexDirection="column">
      <TerminalWindow
        color={statusColor[activeJob.status]}
        // oxlint-disable-next-line typescript/no-base-to-string
        title={[
          activeJob.name,
          activeJob.timeWorkerMs ? `(${humanTimeDuration(activeJob.timeWorkerMs)})` : null,
          !activeJob.timeWorkerMs && activeJob.startTimeMs ? (
            <ElapsedTime startTimeMs={activeJob.startTimeMs} parenthesis />
          ) : null,
        ]
          .filter(Boolean)
          .map((part, i) => (
            <Fragment key={i}>
              {i > 0 && ' '}
              {part}
            </Fragment>
          ))}
        id={activeJob.id}
        status={statusIcon[activeJob.status]}
        instructions={
          showHelp && (
            <InstructionsTerminal
              activeJobStatus={activeJob.status}
              heightOffset={heightOffset}
              showMaximized={showMaximized}
            />
          )
        }
        height={rows - heightView}
        inProgress={activeJob.status === 'running'}
        showMaximized={showMaximized}
        showHelp={showHelp}
      >
        {activeJob.logs.length === 0 ? (
          <Text dimColor>Waiting for output...</Text>
        ) : (
          activeJob.logs.map((log, i) => <RunJobLog key={i} log={log} showTimestamps={showTimestamps} />)
        )}
      </TerminalWindow>
    </Box>
  );
};
