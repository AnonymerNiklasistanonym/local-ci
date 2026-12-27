import { Badge } from '@inkjs/ui';
import { Box, Text } from 'ink';
import { useTranslation } from 'react-i18next';

import type { InternalJob } from '#local-ci/core/config/pipeline/pipeline.js';

interface InfoJobProps {
  job: InternalJob;
  verbose?: boolean;
}

export const InfoJob = ({ job, verbose = false }: InfoJobProps) => {
  const { t } = useTranslation();

  const { allowedToFail, internalCommands, labels, name, optional } = job;

  return (
    <Box flexDirection="column" marginLeft={1}>
      <Box flexDirection="row" gap={1}>
        <Text>
          #{job.id} {name ?? t('info-job')}
        </Text>
        {optional && <Badge color={'yellow'}>{t('info-disabled-by-default')}</Badge>}
        {allowedToFail === true && <Badge color={'yellow'}>{t('generic.allowed-to-fail')}</Badge>}
        {allowedToFail === 'subcommands' && (
          <Badge color={'yellow'}>
            {t('generic.allowed-to-fail')}: {allowedToFail}
          </Badge>
        )}
        {labels?.map((label, l) => (
          <Badge key={l} color={'magenta'}>
            <Text>:{label}</Text>
          </Badge>
        ))}
      </Box>
      {verbose && (
        <Box key={'command'} marginLeft={1}>
          <Text dimColor>$ {JSON.stringify({ commands: job.commands, cwd: job.cwd })}</Text>
          <Text dimColor>$ internalCommands: {JSON.stringify(internalCommands)}</Text>
        </Box>
      )}
      {internalCommands.map((internalCommand, k) => {
        const { command, cwd, shell } = internalCommand;
        return (
          <Box key={k} flexDirection="row" marginLeft={1} gap={1}>
            {cwd && (
              <Badge key={cwd} color={'gray'}>
                <Text>cd {cwd}</Text>
              </Badge>
            )}
            {typeof command === 'string' && <Text dimColor>$ {command}</Text>}
            {Array.isArray(command) && <Text dimColor>$ {command.join(' ')}</Text>}
            {shell && (
              <>
                <Badge color={'blue'}>{shell.name}</Badge>
                <Text dimColor>({[shell.file, ...(shell.args || []), shell.flag].filter(Boolean).join(' ')})</Text>
              </>
            )}
          </Box>
        );
      })}
    </Box>
  );
};
