import { ProgressBar, ThemeProvider } from '@inkjs/ui';
import { Box, Text, renderToString, useApp, useBoxMetrics, useInput, useWindowSize } from 'ink';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { CommandReturnValue } from '#local-ci/cli/index.js';
import type { GenericViewProps } from '#local-ci/ui/App.js';
import { Line } from '#local-ci/ui/components/Line.js';
import { ManualExit } from '#local-ci/ui/components/ManualExit.js';
import { statusColor } from '#local-ci/ui/constants/status.js';
import { useSettingsStore } from '#local-ci/ui/stores/settings.js';
import { progressBarTheme } from '#local-ci/ui/theme/index.js';

import { Instructions } from './components/Instructions.js';
import { Separator } from './components/Separator.js';
import { copyLogs } from './helper/copyLogs.js';
import { createJobStateDisplayName } from './helper/state/info.js';
import { RunJobDetails } from './RunJobDetails.js';
import { RunJobLog } from './RunJobLog.js';
import { RunPipelineStatus } from './RunPipelineStatus.js';
import { usePipeline } from './usePipeline.js';

interface RunViewProps extends GenericViewProps {
  renderAsString?: boolean;
}

export function RunView({ config, fullscreen, interactive, logFilePrefix, logger, timestamps, preset }: RunViewProps) {
  const { columns } = useWindowSize();
  const { t } = useTranslation();
  const { jobStates, pipelineState, progress, stageStates, reset, retryJob, toggleSuspend, currentStage } = usePipeline(
    {
      logFilePrefix,
      logger,
      shells: (config.presets && preset in config.presets && config.presets[preset].shells) || undefined,
      stages: config.pipeline.internalStages,
    },
  );
  const { exit } = useApp();

  const [activeJobTracker, setActiveJobTracker] = useState<{ id: string } | undefined>(undefined);
  const [showTimestamps, setShowTimestamps] = useState(timestamps);
  // Remove 2 lines because this was needed on my machine for no specific reason :)
  const [terminalHeight, setTerminalHeight] = useState(fullscreen ? 0 : 2);
  const [interactiveState, setInteractiveState] = useState(interactive);
  const [showTerminalComponentMaximized, setShowTerminalComponentMaximized] = useState(false);
  const [help, setHelp] = useState(false);

  const containerRef = useRef(null);
  const { height: containerHeight, hasMeasured } = useBoxMetrics(containerRef);

  const showProgressBar = pipelineState === 'running';
  const showInstructions = interactiveState || pipelineState === 'running';

  const activeJob = jobStates.find((a) => a.id === activeJobTracker?.id);

  const verbose = useSettingsStore((s) => s.verbose);

  const showAdditionalOutputOnExit = fullscreen || (activeJob && showTerminalComponentMaximized);

  const additionalOutput = useCallback(
    () =>
      renderToString(
        <>
          {/* Print failed jobs to the console after exiting the interactive render process */}
          {jobStates
            .filter((a) => a.status === 'error')
            .toSorted((a, b) => a.id.localeCompare(b.id))
            .map((job) => (
              <Box key={job.id} flexDirection="column">
                <Line />
                <Text color={statusColor[job.status]}>{createJobStateDisplayName(job)}</Text>
                <Line />
                {job.logs.map((log, i) => (
                  <RunJobLog key={i} log={log} showTimestamps={timestamps} />
                ))}
              </Box>
            ))}
          {/* Print status at the end in case the terminal overflows which hides the status */}
          {/* Print stage status to the console after exiting the interactive render process */}
          {showAdditionalOutputOnExit && (
            <>
              <RunPipelineStatus jobs={jobStates} stages={stageStates} currentStage={currentStage} />
              <Separator configName={config.displayName} presetName={preset} pipelineState={pipelineState} />
            </>
          )}
        </>,
        { columns: process.stdout.columns },
      ),
    [
      config.displayName,
      preset,
      pipelineState,
      currentStage,
      jobStates,
      showAdditionalOutputOnExit,
      stageStates,
      timestamps,
    ],
  );

  const exitView = useCallback(() => {
    // oxlint-disable-next-line typescript/switch-exhaustiveness-check
    switch (pipelineState) {
      case 'success':
      case 'warning':
        exit({ additionalOutput, exitCode: 0 } satisfies CommandReturnValue);
        return;
      case 'error':
        exit({ additionalOutput, exitCode: 1 } satisfies CommandReturnValue);
        return;
      default:
      // Do nothing
    }
  }, [additionalOutput, exit, pipelineState]);

  useInput((input, key) => {
    //#region Global Keyboard Shortcuts
    if (key.leftArrow || key.rightArrow) {
      setActiveJobTracker((prev) => {
        const jobsSorted = jobStates.toSorted((a, b) => a.id.localeCompare(b.id));
        // Return nothing if there are no jobs
        if (jobsSorted.length === 0) return undefined;
        // Return either the first element or find the last one and then go to the next one
        const previousIndex = jobsSorted.findIndex((a) => a.id === prev?.id);
        let id: string;
        if (previousIndex === -1) {
          // If there are any currently relevant active jobs go to the first/last one of them initally
          const relevantActiveJobs = jobsSorted.filter(
            (a) => a.status === 'error' || a.status === 'warning' || a.status === 'running',
          );
          if (relevantActiveJobs.length > 0) {
            id = key.leftArrow ? relevantActiveJobs.slice(-1)[0].id : relevantActiveJobs[0].id;
          } else {
            // If no relevant jobs exist go to the first/last active job
            const index = key.leftArrow ? jobsSorted.length - 1 : 0;
            id = jobsSorted[index].id;
          }
        } else {
          const index = (previousIndex + (key.leftArrow ? -1 : 1) + jobsSorted.length) % jobsSorted.length;
          id = jobsSorted[index].id;
        }
        return { id };
      });
    }

    if (input === 'p') {
      logger.debug(`User pressed ${input} to toggle pause of the pipeline`);
      toggleSuspend();
    }

    if (input === 'r') {
      logger.debug(`User pressed ${input} to restart the pipeline`);
      setActiveJobTracker(undefined);
      setShowTerminalComponentMaximized(false);
      reset();
    }

    if (input === 's') {
      logger.debug(`User pressed ${input} to skip the pipeline`);
      const exitCode = 0;
      exit({
        additionalOutput: () =>
          additionalOutput() +
          '\n' +
          renderToString(
            <ManualExit
              message={t('message-pipeline-manual-exit-skip')}
              exitCode={exitCode}
              pipelineState={pipelineState}
            />,
            {
              columns: process.stdout.columns,
            },
          ),
        exitCode,
      } satisfies CommandReturnValue);
    }

    if (input === 'i') {
      logger.debug(`User pressed ${input} to change the interactive mode`);
      setInteractiveState((prev) => {
        if (prev === false) return true;
        if (prev === true) return 'warning';
        if (prev === 'warning') return 'fail';
        if (prev === 'fail') return 'error';
        return false;
      });
    }

    if (input === 'e' && pipelineState && pipelineState !== 'running') {
      logger.debug(`User pressed ${input} to exit interactive view`);
      const exitCode = pipelineState === 'warning' || pipelineState === 'success' ? 0 : 1;
      exit({
        additionalOutput: () =>
          additionalOutput() +
          '\n' +
          renderToString(
            <ManualExit
              message={t('message-pipeline-manual-exit-interactive')}
              exitCode={exitCode}
              pipelineState={pipelineState}
            />,
            {
              columns: process.stdout.columns,
            },
          ),
        exitCode,
      } satisfies CommandReturnValue);
    }

    if (input === 'q') {
      logger.debug(`User pressed ${input} to close the program`);
      exit({
        additionalOutput: () =>
          additionalOutput() +
          '\n' +
          renderToString(
            <ManualExit message={t('message-pipeline-manual-exit-quit')} exitCode={1} pipelineState={pipelineState} />,
            {
              columns: process.stdout.columns,
            },
          ),
        exitCode: 1,
      } satisfies CommandReturnValue);
    }

    if (input === 'h') {
      logger.debug(`User pressed ${input} to toggle help`);
      setHelp((prev) => !prev);
    }
    //#endregion

    //#region Active Job Keyboard Shortcuts
    if (activeJob && input.toLowerCase() === 'c' && activeJob) {
      logger.debug(`User pressed ${input} to copy the current logs`);
      copyLogs(activeJob, showTimestamps, input === 'c', verbose);
    }

    if (activeJob && input === 't') {
      logger.debug(`User pressed ${input} to toggle timestamps in terminal`);
      setShowTimestamps((prev) => !prev);
    }

    if (activeJob && input === 'j') {
      logger.debug(`User pressed ${input} to retry job`);
      retryJob(activeJob.id);
    }

    if ((activeJob && input === '+') || input === '-') {
      logger.debug(`User pressed ${input} to change the terminal component size`);
      setTerminalHeight((prev) => prev + (input === '-' ? 1 : -1));
    }

    if (input === 'm' && activeJob) {
      logger.debug(`User pressed ${input} to minimize/maximize the current rendered terminal component`);
      setShowTerminalComponentMaximized((prev) => !prev);
    }
    //#endregion
  });

  useEffect(() => {
    // If no job was selected and the pipeline has failed automatically select the first failed job
    if (pipelineState && interactiveState && activeJobTracker === undefined) {
      // oxlint-disable-next-line typescript/switch-exhaustiveness-check
      switch (pipelineState) {
        case 'warning':
        case 'error':
          for (const job of jobStates.toSorted((a, b) => a.id.localeCompare(b.id))) {
            if (job.status === pipelineState) {
              // TODO Fix later
              // oxlint-disable-next-line react/set-state-in-effect
              setActiveJobTracker({ id: job.id });
              break;
            }
          }
          break;
      }
    }
  }, [activeJobTracker, interactiveState, jobStates, pipelineState]);

  useEffect(() => {
    // Exit if pipeline has finished and interactive does not prevent it
    // oxlint-disable-next-line typescript/switch-exhaustiveness-check
    switch (pipelineState) {
      case 'success':
        if (interactiveState === true) {
          logger.info({ interactive: interactiveState, pipelineState }, 'do not exit interactive mode');
          return;
        }
        exitView();
        break;
      case 'warning':
        if (interactiveState === true || interactiveState === 'warning') {
          logger.info({ interactive: interactiveState, pipelineState }, 'do not exit interactive mode');
          return;
        }
        exitView();
        break;
      case 'fail':
        if (interactiveState === true || interactiveState === 'warning' || interactiveState === 'fail') {
          logger.info({ interactive: interactiveState, pipelineState }, 'do not exit interactive mode');
          return;
        }
        exitView();
        break;
      case 'error':
        if (
          interactiveState === true ||
          interactiveState === 'warning' ||
          interactiveState === 'fail' ||
          interactiveState === 'error'
        ) {
          logger.info({ interactive: interactiveState, pipelineState }, 'do not exit interactive mode');
          return;
        }
        exitView();
        break;
    }
  }, [exitView, interactiveState, logger, pipelineState]);

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    setTerminalHeight((prev) => prev + (help ? -1 : 1));
  }, [help]);

  return (
    <Box flexDirection="column">
      {/* Add this box purely to measure the height of this part of the view */}
      <Box ref={containerRef} flexDirection="column">
        {!showTerminalComponentMaximized && (
          <>
            {/* Progress bar */}
            {showProgressBar && (
              <Box width={columns}>
                <ThemeProvider theme={progressBarTheme}>
                  <ProgressBar value={progress} />
                </ThemeProvider>
              </Box>
            )}
            {/* Stages & Jobs */}
            <RunPipelineStatus
              jobs={jobStates}
              stages={stageStates}
              activeJob={activeJob}
              currentStage={currentStage}
            />

            {/* Divider and instructions */}
            {showInstructions && (
              <Box flexDirection="column">
                <Separator configName={config.displayName} presetName={preset} pipelineState={pipelineState} />
                {help && <Instructions interactive={interactiveState} pipelineState={pipelineState} />}
              </Box>
            )}
          </>
        )}
      </Box>
      {/* Current job's log area */}
      {activeJob && (
        <RunJobDetails
          activeJob={activeJob}
          heightOffset={terminalHeight}
          heightView={
            hasMeasured
              ? containerHeight + terminalHeight
              : stageStates.length + (showInstructions ? 2 : 0) + (showProgressBar ? 1 : 0) + terminalHeight
          }
          showTimestamps={showTimestamps}
          showMaximized={showTerminalComponentMaximized}
          showHelp={help}
        />
      )}
    </Box>
  );
}
