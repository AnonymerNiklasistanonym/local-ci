import { Box, Text } from 'ink';

import { humanTimeDuration } from '#local-ci/core/utils/humanTimeDuration.js';
import { ElapsedTime } from '#local-ci/ui/components/ElapsedTime.js';
import { statusColor } from '#local-ci/ui/constants/status.js';
import type { JobState, StageState } from '#local-ci/workers/states.js';

interface RunPipelineStatusProps {
  stages: StageState[];
  jobs: JobState[];
  activeJob?: JobState;
}

export const RunPipelineStatus = ({ stages, jobs, activeJob }: RunPipelineStatusProps) => {
  return (
    <Box flexDirection="row" gap={2}>
      {/* Stages */}
      <Box flexDirection="column">
        {stages.map((stage, i) => {
          const isActive = (activeJob?.id && activeJob.id.startsWith(stage.id)) || false;
          return (
            <Box flexDirection="row" key={i}>
              <Text color={'gray'} bold inverse={isActive}>
                {stage.id}
              </Text>
              <Text color={statusColor[stage.status]} bold inverse={isActive}>
                {' '}
                {stage.name}
              </Text>
              {stage.startTimeMs && (
                <Text color={statusColor[stage.status]} inverse={isActive}>
                  {' '}
                  (
                  {stage.timeWorkerMs ? (
                    humanTimeDuration(stage.timeWorkerMs)
                  ) : (
                    <ElapsedTime startTimeMs={stage.startTimeMs} />
                  )}
                  )
                </Text>
              )}
            </Box>
          );
        })}
      </Box>
      {/* Jobs */}
      <Box flexDirection="column">
        {stages.map((stage, indexStage) => {
          const stageJobs = jobs.filter((a) => a.id.startsWith(`${stage.id}.`));
          return (
            <Box flexDirection="row" key={indexStage} gap={2}>
              {stageJobs.map((job, indexJob) => {
                const jobId = `${indexStage + 1}.${indexJob + 1}`;
                const isActive = job.id === activeJob?.id;
                return (
                  <Box flexDirection="row" key={indexJob}>
                    <Text color={'gray'} inverse={isActive}>
                      {jobId}
                    </Text>
                    <Text color={statusColor[job.status]} inverse={isActive}>
                      {' '}
                      {job.name}
                    </Text>
                    {job.startTimeMs && (
                      <Text color={statusColor[job.status]} inverse={isActive}>
                        {' '}
                        (
                        {job.timeWorkerMs ? (
                          humanTimeDuration(job.timeWorkerMs)
                        ) : (
                          <ElapsedTime startTimeMs={job.startTimeMs} />
                        )}
                        )
                      </Text>
                    )}
                  </Box>
                );
              })}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};
