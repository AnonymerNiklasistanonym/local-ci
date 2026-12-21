import { Badge } from '@inkjs/ui';
import { Box, Text } from 'ink';

import type { Job } from '#local-ci/core/config/pipeline/job/job.js';
import type { Preset } from '#local-ci/core/config/preset/preset.js';
import { resolveShell } from '#local-ci/core/config/shellResolver.js';
import {
  getPlatformCommands,
  getVariableValue,
  resolvePlatformCommands,
} from '#local-ci/core/config/variableResolver.js';

interface InfoJobProps {
  indexStage: number;
  indexJob: number;
  job: Job;
  preset?: Preset;
}

export const InfoJob = ({ indexStage, indexJob, job, preset }: InfoJobProps) => {
  const resolvedPlatformCommands = resolvePlatformCommands(job.commands, (name) =>
    getVariableValue(preset?.variables, name),
  );
  const currentPlatformCommands = getPlatformCommands(resolvedPlatformCommands);
  return (
    <Box flexDirection="column" marginLeft={1}>
      <Box flexDirection="row" gap={1}>
        <Text>
          #{indexStage}.{indexJob} {job.name ?? 'Job'}
        </Text>
        {job.optional ? <Badge color={'yellow'}>disabled by default</Badge> : ''}
        {job.allowedToFail ? <Badge color={'yellow'}>allowed to fail</Badge> : ''}
        {job.labels?.map((label, l) => (
          <Badge key={l} color={'magenta'}>
            <Text>:{label}</Text>
          </Badge>
        ))}
        {job.cwd && (
          <Badge key={job.cwd} color={'gray'}>
            <Text>cd {job.cwd}</Text>
          </Badge>
        )}
      </Box>
      {/* Debugging
      <Box key={'command'} marginLeft={1}>
        <Text dimColor>$ {JSON.stringify(resolvedPlatformCommands)}</Text>
        <Text dimColor>$ {JSON.stringify(currentPlatformCommands)}</Text>
      </Box>
      */}
      {typeof currentPlatformCommands === 'string' && (
        <Box key={'command'} marginLeft={1}>
          <Text dimColor>$ {currentPlatformCommands}</Text>
        </Box>
      )}
      {Array.isArray(currentPlatformCommands) &&
        currentPlatformCommands.map((command, k) => {
          const shell =
            (typeof command === 'object' && 'run' in command && resolveShell(preset?.shells, command.shell)) ||
            undefined;
          return (
            <Box key={k} flexDirection="row" marginLeft={1} gap={1}>
              {typeof command === 'string' && <Text dimColor>$ {command}</Text>}
              {Array.isArray(command) && <Text dimColor>$ {command.join(' ')}</Text>}
              {typeof command === 'object' && 'run' in command && (
                <>
                  <Text dimColor>$ {command.run}</Text>
                  {/* TODO Add actual shell arguments here */}
                  <Badge color={shell ? 'blue' : 'red'}>{command.shell}</Badge>
                  {shell && (
                    <Text dimColor>({[shell.file, ...(shell.args || []), shell.flag].filter(Boolean).join(' ')})</Text>
                  )}
                  {!shell && <Text color={'red'}>(Unable to find shell)</Text>}
                </>
              )}
            </Box>
          );
        })}
    </Box>
  );
};
