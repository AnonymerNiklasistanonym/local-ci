import { type Static, Type } from 'typebox';

//#region Commands
export const CommandsT = Type.Array(
  Type.Union([
    Type.Array(
      Type.String({
        description: 'Commands that should be run in order after each other',
      }),
    ),
    Type.String({
      description: 'Commands that should be run in order after each other',
    }),
  ]),
  {
    additionalProperties: false,
    description: 'A list of commands to execute',
    title: 'Commands',
  },
);
export type Commands = Static<typeof CommandsT>;
//#endregion

//#region Job
export const JobT = Type.Object(
  {
    allowedToFail: Type.Optional(
      Type.Boolean({
        description: 'On failure continue do not stop and continue with the next stage',
      }),
    ),
    commands: CommandsT,
    commandsWindows: Type.Optional(CommandsT),
    cwd: Type.Optional(
      Type.String({
        description: 'Directory in which the commands should be run',
      }),
    ),
    explicit: Type.Optional(
      Type.Boolean({
        description: 'Only run this job if explicitly requested',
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

//#region Stage
export const StageT = Type.Object(
  {
    explicit: Type.Optional(
      Type.Boolean({
        description: 'Only run this stage if explicitly requested',
      }),
    ),
    jobs: Type.Array(JobT),
    labels: Type.Optional(
      Type.Array(
        Type.String({
          description: 'A label to filter stages',
        }),
      ),
    ),
    mandatory: Type.Optional(
      Type.Boolean({
        description: 'Always run this stage, even when filter is applied',
      }),
    ),
    name: Type.Optional(Type.String({ description: 'The name of the stage' })),
  },
  {
    additionalProperties: false,
    description: 'A stage runs jobs in parallel',
    title: 'Stage',
  },
);
export type Stage = Static<typeof StageT>;

export const InternalStageT = Type.Intersect([
  StageT,
  Type.Object({
    id: Type.String({ description: 'Internal pipeline ID for this stage' }),
    jobs: Type.Array(InternalJobT),
  }),
]);

export type InternalStage = Static<typeof InternalStageT>;
//#endregion

//#region Pipeline
export const PipelineT = Type.Object(
  {
    name: Type.Optional(Type.String({ description: 'The name of the pipeline' })),
    stages: Type.Array(StageT),
  },
  {
    additionalProperties: false,
    description: 'A list of stages that should be run in sequence',
    title: 'Pipeline',
  },
);
export type Pipeline = Static<typeof PipelineT>;

export const InternalPipelineT = Type.Intersect([
  PipelineT,
  Type.Object({
    stages: Type.Array(InternalStageT),
  }),
]);

export type InternalPipeline = Static<typeof InternalPipelineT>;
//#endregion
