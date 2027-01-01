import { Box, Text, useWindowSize } from 'ink';

import { humanTimeDuration } from '#local-ci/core/utils/humanTimeDuration.js';
import { ElapsedTime } from '#local-ci/ui/components/ElapsedTime.js';
import { statusColor } from '#local-ci/ui/constants/status.js';
import type { JobState, StageState } from '#local-ci/workers/states.js';

interface RunPipelineStatusProps {
  stages: StageState[];
  jobs: JobState[];
  activeJob?: JobState;
  currentStage?: string;
}

/** Render a stage label to a plain string purely for measurement. */
const stageLabel = (stage: StageState): string => {
  const duration = stage.startTimeMs
    ? stage.timeWorkerMs
      ? ` (${humanTimeDuration(stage.timeWorkerMs)})`
      : ` (${humanTimeDuration(performance.now() - stage.startTimeMs)})`
    : '';
  return `${stage.id} ${stage.name}${duration}`;
};

interface StatusStageProps {
  stage: StageState;
  isCurrentStage: boolean;
  isActive: boolean;
}

const StatusStage = ({ stage, isActive, isCurrentStage }: StatusStageProps) => {
  return (
    <Box flexDirection="row" flexShrink={0}>
      <Text color={'gray'} bold={!isCurrentStage} inverse={isActive}>
        {stage.id}
      </Text>
      <Text color={statusColor[stage.status]} bold={!isCurrentStage} inverse={isActive}>
        {' '}
        {stage.name}
      </Text>
      {stage.startTimeMs && (
        <Text color={statusColor[stage.status]} inverse={isActive}>
          {' '}
          (
          {stage.timeWorkerMs ? humanTimeDuration(stage.timeWorkerMs) : <ElapsedTime startTimeMs={stage.startTimeMs} />}
          )
        </Text>
      )}
    </Box>
  );
};

interface StatusJobProps {
  jobId: string;
  job: JobState;
  isActive: boolean;
}

const StatusJob = ({ jobId, job, isActive }: StatusJobProps) => {
  return (
    <Box flexDirection="row" flexShrink={0}>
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
          ({job.timeWorkerMs ? humanTimeDuration(job.timeWorkerMs) : <ElapsedTime startTimeMs={job.startTimeMs} />})
        </Text>
      )}
    </Box>
  );
};

export const RunPipelineStatus = ({ stages, jobs, activeJob, currentStage }: RunPipelineStatusProps) => {
  const { columns } = useWindowSize();

  // Longest stage label determines the fixed left column width (plus the gap)
  const stageColWidth = Math.max(0, ...stages.map((s) => stageLabel(s).length));
  // The remaining width is for the jobs
  const jobsWidth = Math.max(1, columns - stageColWidth);

  return (
    <Box flexDirection="column">
      {stages.map((stage, indexStage) => {
        const isStageActive = (activeJob?.id && activeJob.id.startsWith(stage.id)) || false;
        const stageJobs = jobs.filter((a) => a.id.startsWith(`${stage.id}.`));

        return (
          <Box flexDirection="row" key={indexStage}>
            {/* Fixed width stage */}
            <Box width={stageColWidth} flexShrink={0} marginRight={3}>
              <StatusStage stage={stage} isActive={isStageActive} isCurrentStage={currentStage === stage.id} />
            </Box>

            {/* Remaining width jobs (wraps) */}
            <Box flexDirection="row" flexWrap="wrap" columnGap={2} rowGap={0} width={jobsWidth}>
              {stageJobs.map((job, indexJob) => {
                const jobId = `${indexStage + 1}.${indexJob + 1}`;
                return <StatusJob key={indexJob} jobId={jobId} job={job} isActive={job.id === activeJob?.id} />;
              })}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
};
