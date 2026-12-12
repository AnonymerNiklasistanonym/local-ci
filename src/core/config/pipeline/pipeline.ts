import { type Static, Type } from 'typebox';

import { JobT } from './job/job.js';
import { StageT } from './stage/stage.js';

//#region Internal Job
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

//#region Internal Stage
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
