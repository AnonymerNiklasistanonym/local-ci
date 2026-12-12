import { type Static, Type } from 'typebox';

//#region Variable
export const VariableValueT = Type.Union([Type.Array(Type.String()), Type.String()], {
  title: 'Variable Value',
});
export type VariableValue = Static<typeof VariableValueT>;

export const VariableObjectT = Type.Object(
  {
    description: Type.Optional(Type.String()),
    value: VariableValueT,
  },
  {
    additionalProperties: false,
    title: 'Variable Object',
  },
);
export type VariableObject = Static<typeof VariableObjectT>;

export const VariableT = Type.Union([VariableValueT, VariableObjectT], {
  title: 'Variable',
});
export type Variable = Static<typeof VariableT>;
//#endregion

//#region Variables
export const VariablesT = Type.Record(Type.String(), VariableT, {
  title: 'Variables',
});
export type Variables = Static<typeof VariablesT>;
//#endregion
