import { type Static, Type } from 'typebox';

import { PlatformCommandsT } from './commands.js';

//#region Job
export const JobT = Type.Object(
  {
    allowedToFail: Type.Optional(
      Type.Union([
        Type.Boolean({
          description: 'On failure do not stop and continue with the next stage',
        }),
        Type.Literal('subcommands', {
          description:
            'On failure do not only stop and continue with the next stage but even continue with the next command if there are multiple subcommands',
        }),
      ]),
    ),
    commands: PlatformCommandsT,
    cwd: Type.Optional(
      Type.String({
        description: 'Directory in which the commands should be run',
      }),
    ),
    labels: Type.Optional(
      Type.Array(
        Type.String({
          description: 'A label to filter jobs',
        }),
      ),
    ),
    mandatory: Type.Optional(
      Type.Boolean({
        description: 'Always run this job, even when filter is applied',
      }),
    ),
    name: Type.Optional(Type.String({ description: 'The name of the job' })),
    optional: Type.Optional(
      Type.Boolean({
        description: 'Run this job not by default',
      }),
    ),
  },
  {
    additionalProperties: false,
    description: 'A job runs a sequence of commands',
    title: 'Job',
  },
);
export type Job = Static<typeof JobT>;

export const InternalJobT = Type.Intersect([
  JobT,
  Type.Object({
    id: Type.String({ description: 'Internal pipeline ID for this job' }),
    stageId: Type.String({
      description: 'Internal pipeline ID for this jobs stage',
    }),
  }),
]);

export type InternalJob = Static<typeof InternalJobT>;
//#endregion
