import { humanTimeDuration } from '#local-ci/core/utils/humanTimeDuration.js';
import type { JobState } from '#local-ci/workers/states.js';

export const createJobStateInfo = (jobState: JobState, logs: boolean = false) => {
  const infos: string[] = [];

  if (jobState.exitCode !== undefined && logs) {
    infos.push(`Exit code: ${jobState.exitCode}`);
  } else if (jobState.exitCode !== undefined && jobState.exitCode !== 0) {
    infos.push(`${jobState.exitCode}`);
  }

  if (jobState.timeWorkerMs) {
    const totalTime = humanTimeDuration(jobState.timeWorkerMs);
    infos.push(logs ? `Total time: ${totalTime}` : totalTime);
  } else if (logs && jobState.startTimeMs) {
    infos.push(`Time until now: ${humanTimeDuration(performance.now() - jobState.startTimeMs)}`);
  }

  if (jobState.startDate) {
    const timestamp = new Date(jobState.startDate).toISOString(); // "2026-12-30T13:23:45.123Z"
    infos.push(logs ? `Started at: ${timestamp}` : timestamp);
  }

  return infos;
};

export const createJobStateDisplayName = (jobState: JobState) => {
  if (jobState.name) {
    return `${jobState.name} (${jobState.id})`;
  }
  return jobState.id;
};
