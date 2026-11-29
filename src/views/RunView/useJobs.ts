import type { Worker } from 'worker_threads';

import type { Logger } from 'pino';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { InternalStage } from '../../config/pipeline.js';
import { createWorkerJob, type CreateWorkerJobResult } from '../../worker/createJob.js';
import type { JobState, StageState } from '../../worker/states.js';
import { updateJobState } from '../../worker/states/updateJobState.js';
import { updateStageState } from '../../worker/states/updateStageState.js';

interface UseJobsProps {
  stages: InternalStage[];
  logger: Logger;
}

export function useJobs({ stages, logger }: UseJobsProps) {
  /** All stages */
  const [stagesInternal, setStages] = useState<StageState[]>([]);
  /** All started jobs */
  const [jobs, setJobs] = useState<JobState[]>([]);
  const [done, setDone] = useState<'success' | 'warning' | 'error' | undefined>(undefined);
  /** All started workers */
  const workersRef = useRef<Worker[]>([]);
  // Bumping this triggers a re-run from scratch
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    const workers = workersRef.current;

    (async () => {
      let pipelineStatus: 'success' | 'warning' | 'error' = 'success';
      // Create workers for each stage
      let indexStage = 0;
      for (const stage of stages) {
        indexStage++;
        logger.debug({ jobs, stage }, 'Create stage and add jobs from it');
        setStages((prev) =>
          prev.concat({
            id: stage.id,
            name: stage.name,
            progress: 0,
            startTimeMs: performance.now(),
            status: 'running',
          }),
        );
        setJobs((prev) =>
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
        logger.debug({ jobs, stageJobs: stage.jobs }, 'Create a worker for each job');
        /** Abort the worker process before it has finished */
        const abortController = new AbortController();
        const stagePromises: Promise<CreateWorkerJobResult>[] = [];
        let indexJob = 0;
        for (const job of stage.jobs) {
          indexJob++;
          const worker = createWorkerJob(
            job,
            (msg) => {
              setJobs((prev) => prev.map((prevJob) => updateJobState(prevJob, msg, job, logger)));
            },
            (createdWorker) => {
              workersRef.current.push(createdWorker);
            },
            abortController.signal,
            logger,
          );
          stagePromises.push(worker);
        }

        // Wait until all stage promises are done
        logger.debug('Wait until all promises were awaited or a promise is rejected');
        try {
          const results = await Promise.all(stagePromises);
          logger.debug({ results }, 'All promises were awaited');
          const failedJobsTotal = results.filter((a) => a.code !== 0);
          const allowedToFailJobsTotal = failedJobsTotal.filter((a) => a.job.allowedToFail === true);
          const statusTotal =
            failedJobsTotal.length === 0
              ? 'success'
              : failedJobsTotal.length === allowedToFailJobsTotal.length
                ? 'warning'
                : 'error';
          // Update stage states
          setStages((prev) => prev.map((stageState) => updateStageState(stageState, results, stage, logger)));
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
      setDone(pipelineStatus);
    })();

    // Cleanup
    return () => {
      logger.debug('Terminate all workers');
      // Terminate all workers
      workers.forEach((w) => w.terminate());
      workers.length = 0;
    };
  }, [runId]);

  const reset = useCallback(() => {
    // Terminate any running workers so they don't keep posting messages
    workersRef.current.forEach((w) => w.terminate());
    workersRef.current = [];

    setStages([]); // or a fresh initial value
    setJobs([]);
    setDone(undefined);
    setRunId((prev) => prev + 1);
  }, []);

  return { done, jobs, reset, stages: stagesInternal };
}
