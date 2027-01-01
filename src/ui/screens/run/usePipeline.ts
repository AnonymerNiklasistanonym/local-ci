import type { Worker } from 'worker_threads';

import { useWindowSize } from 'ink';
import type { Logger } from 'pino';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';

import type { InternalStage } from '#local-ci/core/config/pipeline/pipeline.js';
import type { Shells } from '#local-ci/core/config/preset/shells.js';
import { createWorkerJob, type CreateWorkerJobResult } from '#local-ci/workers/createJob.js';

import { pipelineReducer, pipelineReducerInitialState, type PipelineReducerAction } from './reducer/pipeline.js';

interface UsePipelineProps {
  stages: InternalStage[];
  logger: Logger;
  logFilePrefix?: string;
  shells?: Shells;
}

export function usePipeline({ shells, stages, logFilePrefix, logger }: UsePipelineProps) {
  const { columns } = useWindowSize();
  const [pipelineState, dispatchPipelineState] = useReducer(pipelineReducer, pipelineReducerInitialState);
  const stateRef = useRef(pipelineState);
  const abortControllerRef = useRef(new AbortController());

  const dispatchPipelineStateNext = useCallback((action: PipelineReducerAction) => {
    const next = pipelineReducer(stateRef.current, action);
    stateRef.current = next;
    dispatchPipelineState(action);
    return next;
  }, []);

  /** All started workers */
  const workersRef = useRef<Worker[]>([]);
  // Bumping this triggers a re-run from scratch
  const [runId, setRunId] = useState(0);

  const columnsRef = useRef(columns);

  useEffect(() => {
    columnsRef.current = columns;
  }, [columns]);

  useEffect(
    () => {
      (async () => {
        dispatchPipelineStateNext({ type: 'run/start' });

        // Create workers for each stage
        for (const stage of stages) {
          logger.debug({ stage }, 'Create stage and add jobs from it');
          dispatchPipelineStateNext({ stage, type: 'stage/add' });
          logger.debug({ stageJobs: stage.internalJobs }, 'Create a worker for each job');

          /** Abort the worker process before it has finished */
          const stagePromises: Promise<CreateWorkerJobResult>[] = [];

          for (const job of stage.internalJobs) {
            const worker = createWorkerJob(
              job,
              (msg) => dispatchPipelineStateNext({ job, logger, msg, type: 'job/update' }),
              (createdWorker) => workersRef.current.push(createdWorker),
              abortControllerRef.current.signal,
              // Remove some columns to fit into the terminal window
              columnsRef.current - 10,
              logger,
              logFilePrefix ? `${logFilePrefix}_worker_${job.id}.log` : undefined,
            );
            stagePromises.push(
              worker
                .then((result) => {
                  logger.debug({ job: job.id, result }, 'Worker resolved');
                  // Send abort signal as soon as one job fails (and is not allowed to fail)
                  const hasError = Boolean(result.error);
                  const failed = result.code !== 0 && !result.job.allowedToFail;
                  if (hasError || failed) {
                    abortControllerRef.current.abort(`Worker for job ${job.id} encountered an error`);
                  }
                  return result;
                })
                .catch((err) => {
                  logger.debug({ job: job.id }, 'Worker rejected, aborting stage');
                  abortControllerRef.current.abort(`Worker for job ${job.id} rejected`);
                  throw err;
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
              .filter((v): v is CreateWorkerJobResult => v !== null);
            logger.debug({ results }, 'All promises were setteled (filtered)');

            const next = dispatchPipelineStateNext({ logger, results, stage, type: 'stage/finish' });
            if (next.pipelineState === 'error') {
              logger.debug({ next }, 'Stop pipeline after encountering an error');
              return;
            }
          } catch (err) {
            logger.debug({ err }, 'Some promises rejected');
            dispatchPipelineStateNext({
              error: err instanceof Error ? err : Error(`Unknwon error: ${JSON.stringify(err)}`),
              type: 'error',
            });
            return;
          }
          logger.debug({ stage }, 'Stages was completed');
        }
        logger.debug({ stages }, 'All stages were completed');

        dispatchPipelineStateNext({ type: 'run/finish' });
      })();

      // Cleanup
      return () => {
        logger.debug('Terminate all workers');
        // Terminate all workers
        workersRef.current.forEach((w) => w.terminate());
        workersRef.current = [];
      };
    },
    // TODO Find a better solution
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
    [dispatchPipelineStateNext, logFilePrefix, logger, runId, shells, stages],
  );

  const reset = useCallback(() => {
    // Terminate any running workers so they don't keep posting messages
    workersRef.current.forEach((w) => w.terminate());
    workersRef.current = [];

    dispatchPipelineStateNext({ type: 'reset' });

    setRunId((prev) => prev + 1);
  }, [dispatchPipelineStateNext]);

  const progress = useMemo(() => {
    if (stages.length === 0 || pipelineState.stageStates.length === 0) return 0;

    const avgJobProgress =
      pipelineState.jobStates.length === 0
        ? 0
        : pipelineState.jobStates.reduce((sum, j) => sum + j.progress, 0) / pipelineState.jobStates.length;

    const completedStageCount = pipelineState.stageStates.filter((s) => s.progress === 100).length;
    const activeStageCount = pipelineState.stageStates.length - completedStageCount;

    const total = completedStageCount * 100 + activeStageCount * avgJobProgress;
    return Math.min(100, total / stages.length);
  }, [stages.length, pipelineState.jobStates, pipelineState.stageStates]);

  return {
    jobStates: pipelineState.jobStates,
    pipelineState: pipelineState.pipelineState,
    progress,
    reset,
    retryJob: (jobId: string) => {
      const existingJob = pipelineState.jobStates.find((jobState) => jobState.id === jobId);
      if (existingJob?.status === 'running' || existingJob?.status === 'suspended') return;

      if (abortControllerRef.current.signal.aborted) {
        abortControllerRef.current = new AbortController();
      }
      dispatchPipelineState({ jobId, type: 'job/retry' });

      for (const stage of stages) {
        for (const job of stage.internalJobs) {
          if (job.id !== jobId) continue;
          const worker = createWorkerJob(
            job,
            (msg) => dispatchPipelineStateNext({ job, logger, msg, type: 'job/update' }),
            (createdWorker) => workersRef.current.push(createdWorker),
            abortControllerRef.current.signal,
            // Remove some columns to fit into the terminal window
            columnsRef.current - 10,
            logger,
            logFilePrefix ? `${logFilePrefix}_worker_${job.id}.log` : undefined,
          );
          worker
            .then((result) => {
              logger.debug({ job: job.id, result }, 'Worker resolved');
              // Send abort signal as soon as one job fails (and is not allowed to fail)
              const hasError = Boolean(result.error);
              const failed = result.code !== 0 && !result.job.allowedToFail;
              if (hasError || failed) {
                abortControllerRef.current.abort(`Worker for job ${job.id} encountered an error`);
              }
              return result;
            })
            .catch((err) => {
              logger.debug({ job: job.id }, 'Worker rejected, aborting stage');
              abortControllerRef.current.abort(`Worker for job ${job.id} rejected`);
              throw err;
            })
            .finally(() => {
              dispatchPipelineState({ type: 'job/retry/finish' });
            });
        }
      }
    },
    stageStates: pipelineState.stageStates,
    toggleSuspend: () => {
      if (pipelineState.pipelineState === 'suspended' || pipelineState.pipelineState === 'running') {
        const running = pipelineState.pipelineState === 'running';
        logger.debug(running ? 'Suspend workers' : 'Resume workers');
        dispatchPipelineState(running ? { type: 'run/suspend' } : { type: 'run/resume' });
        for (const worker of workersRef.current) {
          // oxlint-disable-next-line unicorn/require-post-message-target-origin
          worker.postMessage(running ? { type: 'suspend' } : { type: 'resume' });
        }
      }
    },
  };
}
