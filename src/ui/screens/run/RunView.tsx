import { stripVTControlCharacters } from 'node:util';

import { ProgressBar, ThemeProvider } from '@inkjs/ui';
import clipboardy from 'clipboardy';
import { Box, Text, renderToString, useApp, useBoxMetrics, useInput, useWindowSize } from 'ink';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { CommandReturnValue } from '#local-ci/cli/index.js';
import { humanTimeDuration } from '#local-ci/core/utils/humanTimeDuration.js';
import { humanTimestamp } from '#local-ci/core/utils/humanTimestamp.js';
import type { GenericViewProps } from '#local-ci/ui/App.js';
import { ManualExit } from '#local-ci/ui/components/ManualExit.js';
import { statusColor } from '#local-ci/ui/constants/status.js';
import { useSettingsStore } from '#local-ci/ui/stores/settings.js';
import { progressBarTheme } from '#local-ci/ui/theme/index.js';
import type { JobState } from '#local-ci/workers/states.js';

import { Instructions } from './components/Instructions.js';
import { createJobStateDisplayName, createJobStateInfo } from './helper/state.js';
import { RunJobDetails } from './RunJobDetails.js';
import { RunJobLog } from './RunJobLog.js';
import { RunPipelineStatus } from './RunPipelineStatus.js';
import { usePipeline } from './usePipeline.js';

interface RunViewProps extends GenericViewProps {
  renderAsString?: boolean;
}

const copyLogs = (jobStage: JobState, showTimestamps: boolean, stripAnsiSymbols = true, verbose = false) => {
  clipboardy.writeSync(
    [
      `${createJobStateDisplayName(jobStage)} [${createJobStateInfo(jobStage, true).join(', ')}]`,
      ...jobStage.logs.map((log) => {
        const [timestamp, type, message] = log;
        const timestampString = showTimestamps && timestamp ? `[${humanTimestamp(timestamp)}] ` : '';
        const renderedMessage = (): string => {
          switch (type) {
            case 'start:worker':
              return `<START: using thread ${message.threadId}>`;
            case 'abort':
              return `<ABORT: ${message.reason}>`;
            case 'error':
              return `<ERROR: ${message.errorMessage}>`;
            case 'exit:worker':
              return `<EXIT: ${message.exitCode} | ${humanTimeDuration(message.timeMsWorker)}>`;
            case 'start:command':
              return `$ ${message.parsedCommand}`;
            case 'stdout':
            case 'stderr':
              const updatedMessage = stripAnsiSymbols ? stripVTControlCharacters(message) : message;
              return updatedMessage.trimEnd();
            case 'exit:command':
              return `<EXIT_COMMAND: ${message.exitCodeCommand} | ${humanTimeDuration(message.timeMsCommand)}>`;
            case 'exit:commands':
              return `<EXIT_COMMANDS: ${message.exitCodeCommands} | ${humanTimeDuration(message.timeMsCommands)}>`;
          }
        };
        return `${timestampString}${renderedMessage()}${verbose ? ` ${JSON.stringify(log)}` : ''}`;
      }),
    ].join('\n'),
  );
};

export function RunView({
  config,
  fullscreen,
  interactive,
  logFilePrefix,
  logger,
  timestamps,
  presetName,
}: RunViewProps) {
  const { columns } = useWindowSize();
  const { t } = useTranslation();
  const { pipelineState, stageStates, jobStates, reset } = usePipeline({
    logFilePrefix,
    logger,
    shells: (config.presets && presetName in config.presets && config.presets[presetName].shells) || undefined,
    stages: config.pipeline.internalStages,
  });
  const { exit } = useApp();

  const [activeJobTracker, setActiveJobTracker] = useState<{ id: string } | undefined>(undefined);
  const [showTimestamps, setShowTimestamps] = useState(timestamps);
  // Remove 2 lines because this was needed on my machine for no specific reason :)
  const [terminalHeight, setTerminalHeight] = useState(fullscreen ? 0 : 2);
  const [interactiveState, setInteractiveState] = useState(interactive);

  const containerRef = useRef(null);
  const { height: containerHeight, hasMeasured } = useBoxMetrics(containerRef);

  const showProgressBar = pipelineState === 'running';
  const showInstructions = interactiveState || pipelineState === 'running';

  const activeJob = jobStates.find((a) => a.id === activeJobTracker?.id);

  const verbose = useSettingsStore((s) => s.verbose);

  const overallProgress = useMemo(() => {
    if (jobStates.length === 0) return 0;
    const currentJobProgress =
      jobStates.map((job) => job.progress).reduce((sum, curr) => sum + curr) / jobStates.length;
    const currentStageProgress =
      stageStates.map((stage) => stage.progress).reduce((sum, curr) => sum + curr) / stageStates.length;
    if (currentStageProgress === 100) {
      return currentStageProgress;
    }
    return (
      (currentJobProgress + stageStates.filter((stage) => stage.progress === 100).length * 100) /
      config.pipeline.stages.length
    );
  }, [config.pipeline.stages, jobStates, stageStates]);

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
                <Text dimColor>{'─'.repeat(columns)}</Text>
                <Text color={statusColor[job.status]}>{createJobStateDisplayName(job)}</Text>
                <Text dimColor>{'─'.repeat(columns)}</Text>
                {job.logs.map((log, i) => (
                  <RunJobLog key={i} log={log} />
                ))}
              </Box>
            ))}
          {/* Print status at the end in case the terminal overflows which hides the status */}
          {/* Print stage status to the console after exiting the interactive render process */}
          {fullscreen && <RunPipelineStatus jobs={jobStates} stages={stageStates} />}
        </>,
        { columns: process.stdout.columns },
      ),
    [columns, fullscreen, jobStates, stageStates],
  );

  const exitView = useCallback(() => {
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
    const jobsSorted = jobStates.toSorted((a, b) => a.id.localeCompare(b.id));
    if (key.leftArrow || key.rightArrow) {
      setActiveJobTracker((prev) => {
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
    // Press r to restart
    if (input === 'r') {
      logger.debug(`User pressed ${input} to restart the pipeline`);
      reset();
    }
    // Press s to skip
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
    if (input.toLowerCase() === 'l' && activeJob) {
      logger.debug(`User pressed ${input} to copy the current logs`);
      copyLogs(activeJob, showTimestamps, input === 'l', verbose);
    }
    if (input === 't') {
      logger.debug(`User pressed ${input} to toggle timestamps in terminal`);
      setShowTimestamps((prev) => !prev);
    }
    if (input === '+' || input === '-') {
      logger.debug(`User pressed ${input} to change the terminal size`);
      setTerminalHeight((prev) => prev + (input === '-' ? 1 : -1));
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
  });

  useEffect(() => {
    // If no job was selected and the pipeline has failed automatically select the first failed job
    if (pipelineState && interactiveState && activeJobTracker === undefined) {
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
    switch (pipelineState) {
      case 'success':
        if (interactiveState === true) {
          logger.info({ interactive: interactiveState, pipelineState }, 'do not exit interactive mode');
          return;
        }
        exitView();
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
      case 'warning':
        if (interactiveState === true || interactiveState === 'warning') {
          logger.info({ interactive: interactiveState, pipelineState }, 'do not exit interactive mode');
          return;
        }
        exitView();
        break;
    }
  }, [exitView, interactiveState, logger, pipelineState]);

  return (
    <Box flexDirection="column">
      {/* Add this box purely to measure the height of this part of the view */}
      <Box ref={containerRef} flexDirection="column">
        {/* Progress bar */}
        {showProgressBar && (
          <Box width={columns}>
            <ThemeProvider theme={progressBarTheme}>
              <ProgressBar value={overallProgress} />
            </ThemeProvider>
          </Box>
        )}
        {/* Stages & Jobs */}
        <RunPipelineStatus jobs={jobStates} stages={stageStates} activeJob={activeJob} />

        {/* Divider and instructions */}
        {showInstructions && <Instructions interactive={interactiveState} pipelineState={pipelineState} />}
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
        />
      )}
    </Box>
  );
}
