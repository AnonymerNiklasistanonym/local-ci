import { Box, Text, useWindowSize } from 'ink';

import { ElapsedTime } from '#local-ci/ui/components/ElapsedTime.js';
import { TerminalWindow } from '#local-ci/ui/components/TerminalWindow.js';
import { statusColor, statusIcon } from '#local-ci/ui/constants/status.js';
import type { JobState } from '#local-ci/workers/states.js';

import { createJobStateDisplayName, createJobStateInfo } from './helper/state.js';
import { RunJobLog } from './RunJobLog.js';

interface RunJobDetailsProps {
  /** The current height of the view in order to maximize the terminal scroll window inside it */
  heightView: number;
  activeJob: JobState;
  showTimestamps?: boolean;
}

export const RunJobDetails = ({ activeJob, heightView, showTimestamps }: RunJobDetailsProps) => {
  const { rows } = useWindowSize();
  return (
    <Box flexDirection="column">
      {activeJob.logs.length === 0 ? (
        <Text dimColor>Waiting for output...</Text>
      ) : (
        <TerminalWindow
          color={statusColor[activeJob.status]}
          title={createJobStateDisplayName(activeJob)}
          info={activeJob.status === 'running' ? undefined : createJobStateInfo(activeJob)}
          status={
            activeJob.status === 'running' && activeJob.startTimeMs !== undefined ? (
              <ElapsedTime startTimeMs={activeJob.startTimeMs} />
            ) : (
              statusIcon[activeJob.status]
            )
          }
          height={rows - heightView}
          inProgress={activeJob.status === 'running'}
        >
          {activeJob.logs.map((log, i) => (
            <RunJobLog key={i} log={log} showTimestamps={showTimestamps} />
          ))}
        </TerminalWindow>
      )}
    </Box>
  );
};
