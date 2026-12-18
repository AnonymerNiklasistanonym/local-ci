import type { Worker } from 'worker_threads';

import { useWindowSize } from 'ink';
import type { Logger } from 'pino';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { InternalStage } from '#local-ci/core/config/pipeline/pipeline.js';
import { createWorkerJob, type CreateWorkerJobResult } from '#local-ci/workers/createJob.js';
import type { JobState, PipelineState, StageState } from '#local-ci/workers/states.js';
import { updateJobState } from '#local-ci/workers/states/updateJobState.js';
import { updateStageState } from '#local-ci/workers/states/updateStageState.js';

interface UseJobsProps {
  stages: InternalStage[];
  logger: Logger;
  logFilePrefix?: string;
}

export function useJobs({ stages, logFilePrefix, logger }: UseJobsProps) {
  const { columns } = useWindowSize();
  const [stageStates, setStageStates] = useState<StageState[]>([]);
  const [jobStates, setJobStates] = useState<JobState[]>([]);
  const [pipelineState, setPipelineState] = useState<PipelineState>(undefined);
  /** All started workers */
  const workersRef = useRef<Worker[]>([]);
  // Bumping this triggers a re-run from scratch
  const [runId, setRunId] = useState(0);

  useEffect(
    () => {
      const workers = workersRef.current;

      (async () => {
        setPipelineState('running');
        let pipelineStatus: PipelineState = 'success';
        // Create workers for each stage
        let indexStage = 0;
        for (const stage of stages) {
          indexStage++;
          logger.debug({ stage }, 'Create stage and add jobs from it');
          setStageStates((prev) =>
            prev.concat({
              id: stage.id,
              name: stage.name,
              progress: 0,
              startTimeMs: performance.now(),
              status: 'running',
            }),
          );
          setJobStates((prev) =>
            prev.concat(
              stage.jobs.map(
                (newJob, indexJob) =>
                  ({
                    id: `${indexStage}.${indexJob + 1}`,
                    logs: [],
                    name: newJob.name,
                    progress: 0,
                    startTimeMs: performance.now(),
                    status: 'created',
                  }) satisfies JobState,
              ),
            ),
          );
          logger.debug({ stageJobs: stage.jobs }, 'Create a worker for each job');
          /** Abort the worker process before it has finished */
          const abortController = new AbortController();
          const stagePromises: Promise<CreateWorkerJobResult>[] = [];
          for (const job of stage.jobs) {
            const worker = createWorkerJob(
              job,
              (msg) => {
                setJobStates((prev) => prev.map((prevJob) => updateJobState(prevJob, msg, job, logger)));
              },
              (createdWorker) => {
                workersRef.current.push(createdWorker);
              },
              abortController.signal,
              // Remove some columns to fit into the terminal window
              columns - 10,
              logger,
              logFilePrefix ? `${logFilePrefix}_worker_${job.id}.log` : undefined,
            );
            stagePromises.push(
              worker.then((result) => {
                logger.debug({ job: job.id }, 'Job resolved');
                // Send abort signal as soon as one job fails (and is not allowed to fail)
                if (result.code !== 0 && !result.job.allowedToFail) {
                  logger.debug({ job: result.job }, 'Job failed and is not allowed to fail, aborting stage');
                  abortController.abort();
                }
                return result;
              }),
            );
          }

          // Wait until all stage promises are done
          logger.debug('Wait until all promises were awaited or a promise is rejected');
          try {
            // Allow workers to reject
            const settled = await Promise.allSettled(stagePromises);
            logger.debug({ settled }, 'All promises were setteled');
            const results = settled
              .map((s) => (s.status === 'fulfilled' ? s.value : null))
              .filter(Boolean) as CreateWorkerJobResult[];
            logger.debug({ results }, 'All promises were setteled (filtered)');

            // Update stage states
            setStageStates((prev) => prev.map((stageState) => updateStageState(stageState, results, stage, logger)));

            const failedJobsTotal = results.filter((a) => a.code !== 0 && !a.job.allowedToFail);
            const allowedToFailJobsTotal = results.filter((a) => a.job.allowedToFail);
            const statusTotal =
              failedJobsTotal.length === 0 && allowedToFailJobsTotal.length === 0
                ? 'success'
                : failedJobsTotal.length === 0 && allowedToFailJobsTotal.length > 0
                  ? 'warning'
                  : 'error';
            if (statusTotal === 'warning') {
              pipelineStatus = 'warning';
            }
            if (statusTotal === 'error') {
              pipelineStatus = 'error';
              break;
            }
          } catch (err) {
            logger.debug({ err }, 'Some promises rejected');
            // TODO Update stages
            pipelineStatus = 'error';
            break;
          }
        }
        logger.debug('All stages were completed');

        // Mark the pipeline as done with the final status
        setPipelineState(pipelineStatus);
      })();

      // Cleanup
      return () => {
        logger.debug('Terminate all workers');
        // Terminate all workers
        workers.forEach((w) => w.terminate());
        workers.length = 0;
      };
    },
    // TODO Find a better solution
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
    [columns, logFilePrefix, logger, runId, stages],
  );

  const reset = useCallback(() => {
    // Terminate any running workers so they don't keep posting messages
    workersRef.current.forEach((w) => w.terminate());
    workersRef.current = [];

    setStageStates([]); // or a fresh initial value
    setJobStates([]);
    setPipelineState(undefined);
    setRunId((prev) => prev + 1);
  }, []);

  return { jobStates, pipelineState, reset, stageStates };
}
