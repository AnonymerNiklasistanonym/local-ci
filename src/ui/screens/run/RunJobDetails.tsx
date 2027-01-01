import { Box, Text, useWindowSize } from 'ink';

import { ElapsedTime } from '#local-ci/ui/components/ElapsedTime.js';
import { TerminalWindow } from '#local-ci/ui/components/TerminalWindow.js';
import { statusColor, statusIcon } from '#local-ci/ui/constants/status.js';
import type { JobState } from '#local-ci/workers/states.js';

import { InstructionsTerminal } from './components/InstructionsTerminal.js';
import { createJobStateInfo } from './helper/state.js';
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
      {activeJob.logs.length === 0 ? (
        <Text dimColor>Waiting for output...</Text>
      ) : (
        <TerminalWindow
          color={statusColor[activeJob.status]}
          title={activeJob.name ?? ''}
          id={activeJob.id}
          info={activeJob.status === 'running' ? undefined : createJobStateInfo(activeJob)}
          status={
            activeJob.status === 'running' && activeJob.startTimeMs !== undefined ? (
              <ElapsedTime startTimeMs={activeJob.startTimeMs} />
            ) : (
              statusIcon[activeJob.status]
            )
          }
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
          {activeJob.logs.map((log, i) => (
            <RunJobLog key={i} log={log} showTimestamps={showTimestamps} />
          ))}
        </TerminalWindow>
      )}
    </Box>
  );
};
