import { type Static, Type } from 'typebox';

import { JobT } from '../job/job.js';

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
