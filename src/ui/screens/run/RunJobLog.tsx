import { Badge } from '@inkjs/ui';
import { Box, Text } from 'ink';
import { useTranslation } from 'react-i18next';

import { humanTimeDuration } from '#local-ci/core/utils/humanTimeDuration.js';
import { HUMAN_TIMESTAMP_LABEL_LENGTH, humanTimestamp } from '#local-ci/core/utils/humanTimestamp.js';
import { statusColor } from '#local-ci/ui/constants/status.js';
import { useSettingsStore } from '#local-ci/ui/stores/settings.js';
import type { WorkerLog } from '#local-ci/workers/messages/log.js';

interface RunJobLogProps {
  log: WorkerLog;
  showTimestamps: boolean;
}

export const RunJobLog = ({ log, showTimestamps }: RunJobLogProps) => {
  const [timestamp, type, message] = log;
  const verbose = useSettingsStore((s) => s.verbose);
  const { t } = useTranslation();

  const timestampPrefix = showTimestamps ? (
    <Text color="gray" dimColor>
      {humanTimestamp(timestamp).padEnd(HUMAN_TIMESTAMP_LABEL_LENGTH + 5, ' ')}
    </Text>
  ) : null;
  const verboseInfo = verbose ? (
    <Text color="gray" dimColor>
      {JSON.stringify(log)}
    </Text>
  ) : null;

  if (!verbose && type === 'commands:exit') {
    return null;
  }

  const elements =
    type === 'start' ? (
      <>
        <Badge color="gray">{t('logs-start-thread', { thread: message.threadId })}</Badge>
        {message.allowedToFail === true && <Badge color="yellow">{t('generic.allowed-to-fail')}</Badge>}
        {message.allowedToFail === 'subcommands' && (
          <Badge color="yellow">{t('generic.allowed-to-fail-subcommands')}</Badge>
        )}
      </>
    ) : type === 'command:start' ? (
      <>
        <Text color="gray" bold>
          $ {message.parsedCommand}
        </Text>
        <Text color="gray" dimColor>
          [{message.commandsIndex}/{message.commands}]
        </Text>
        {message.cwd && message.cwd !== process.cwd() && <Badge color="black">CWD: {message.cwd}</Badge>}
        {message.customShell && <Badge color="blue">{message.customShell.name}</Badge>}
        {message.customShell && (
          <Text color="gray" dimColor>
            (
            {[message.customShell.file, ...(message.customShell.args || []), message.customShell.flag]
              .filter(Boolean)
              .join(' ')}
            )
          </Text>
        )}
      </>
    ) : type === 'command:exit' ? (
      <>
        {message.exitCodeCommand === 0 && (
          <Badge color={'green'}>{t('logs-exit-code-command', { code: message.exitCodeCommand })}</Badge>
        )}
        {message.exitCodeCommand !== 0 &&
          (message.allowedToFail ? (
            <Badge color={'yellow'}>{t('logs-exit-code-command', { code: message.exitCodeCommand })}</Badge>
          ) : (
            <Badge color={'red'}>{t('logs-exit-code-command', { code: message.exitCodeCommand })}</Badge>
          ))}
        <Text color="gray" dimColor>
          {humanTimeDuration(message.timeMsCommand)}
        </Text>
      </>
    ) : type === 'commands:exit' ? (
      <>
        {message.exitCodeCommands !== undefined && message.exitCodeCommands !== 0 && (
          <Badge color={'red'}>{t('logs-exit-code-commands', { code: message.exitCodeCommands })}</Badge>
        )}
        <Text color="gray" dimColor>
          {humanTimeDuration(message.timeMsCommands)}
        </Text>
      </>
    ) : type === 'resume' ? (
      <>
        <Badge color={statusColor['suspended']}>{t('logs-resume-command')}</Badge>
        <Text color="gray" dimColor>
          {humanTimeDuration(message.timeMsSuspended)}
        </Text>
      </>
    ) : type === 'suspend' ? (
      <Badge color={statusColor['suspended']}>{t('logs-suspend-command')}</Badge>
    ) : type === 'error' ? (
      <Badge color="red">
        {t('logs-error-message', {
          message: typeof message.errorMessage === 'string' ? `: ${message.errorMessage}` : '',
        })}
      </Badge>
    ) : type === 'abort' ? (
      <Badge color={statusColor['abort']}>
        {t('logs-abort-message', {
          message: typeof message.reason === 'string' ? `: ${message.reason}` : '',
        })}
      </Badge>
    ) : type === 'exit' ? (
      <>
        <Badge color="gray">{t('logs-exit-code', { code: message.exitCode })}</Badge>
        <Text color="gray" dimColor>
          {humanTimeDuration(message.timeMsWorker)}
        </Text>
      </>
    ) : (
      <Text color={type === 'stderr' ? 'yellow' : undefined}>{message.trimEnd()}</Text>
    );

  return (
    <Box gap={1}>
      <Box flexShrink={0}>{timestampPrefix}</Box>
      {elements}
      {verboseInfo}
    </Box>
  );
};
