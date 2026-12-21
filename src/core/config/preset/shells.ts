import { type Static, Type } from 'typebox';

//#region Shell
export const ShellT = Type.Object(
  {
    args: Type.Optional(Type.Array(Type.String())),
    description: Type.Optional(Type.String()),
    file: Type.String(),
    flag: Type.Optional(Type.String()),
  },
  {
    additionalProperties: false,
    title: 'Shell',
  },
);
export type Shell = Static<typeof ShellT>;
//#endregion

//#region Shells
export const ShellsT = Type.Record(Type.String(), ShellT, {
  title: 'Shells',
});
export type Shells = Static<typeof ShellsT>;
//#endregion
