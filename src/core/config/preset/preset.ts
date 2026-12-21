import { type Static, Type } from 'typebox';

import { ShellsT } from './shells.js';
import { VariablesT } from './variables.js';

//#region Only
export const OnlyT = Type.Array(
  Type.String({
    description: 'Stage, :Job or #Label that should be run without anything else',
  }),
  {
    additionalProperties: false,
    description: 'Allowlist of stages, jobs or labels to run',
    title: 'Only',
  },
);
export type Only = Static<typeof OnlyT>;
//#endregion

//#region Skip
export const SkipT = Type.Array(
  Type.String({
    description: 'Stage, :Job or #Label that should be skipped',
  }),
  {
    additionalProperties: false,
    description: 'Blocklist of stages, jobs or labels',
    title: 'Skip',
  },
);
export type Skip = Static<typeof SkipT>;
//#endregion

//#region Also
export const AlsoT = Type.Array(
  Type.String({
    description: 'Stage, :Job or #Label that should be run additionally to everything that is currently selected',
  }),
  {
    additionalProperties: false,
    description: 'List of stages/labels to also run',
    title: 'Skip',
  },
);
export type Also = Static<typeof AlsoT>;
//#endregion

//#region PipelineFilter
export const PipelineFilterT = Type.Object(
  {
    also: Type.Optional(AlsoT),
    only: Type.Optional(OnlyT),
    skip: Type.Optional(SkipT),
  },
  {
    title: 'Pipeline Filter',
  },
);
export type PipelineFilter = Static<typeof PipelineFilterT>;
//#endregion

//#region Preset
export const PresetT = Type.Intersect(
  [
    PipelineFilterT,
    Type.Object({
      shells: Type.Optional(ShellsT),
      variables: Type.Optional(VariablesT),
    }),
  ],
  {
    description: 'A preset contains information to configure running a pipeline',
    title: 'Preset',
  },
);
export type Preset = Static<typeof PresetT>;
//#endregion
