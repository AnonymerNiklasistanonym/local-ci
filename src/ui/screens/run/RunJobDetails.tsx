import { Box, Text, useWindowSize } from 'ink';

import type { CommandOptions } from '#local-ci/cli/index.js';
import { ElapsedTime } from '#local-ci/ui/components/ElapsedTime.js';
import { TerminalWindow } from '#local-ci/ui/components/TerminalWindow.js';
import { statusColor, statusIcon } from '#local-ci/ui/constants/status.js';
import type { JobState, PipelineState } from '#local-ci/workers/states.js';

import { InstructionsTerminal } from './components/InstructionsTerminal.js';
import { createJobStateInfo } from './helper/state.js';
import { RunJobLog } from './RunJobLog.js';

interface RunJobDetailsProps {
  /** The current height of the view in order to maximize the terminal scroll window inside it */
  heightView: number;
  heightOffset: number;
  activeJob: JobState;
  showTimestamps?: boolean;
  interactive: CommandOptions['interactive'];
  pipelineState: PipelineState;
}

export const RunJobDetails = ({
  activeJob,
  heightOffset,
  heightView,
  interactive,
  pipelineState,
  showTimestamps,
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
            <InstructionsTerminal
              interactive={interactive}
              activeJob={activeJob}
              pipelineState={pipelineState}
              heightOffset={heightOffset}
            />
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
