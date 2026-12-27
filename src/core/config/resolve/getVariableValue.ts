import type { Variables } from '../preset/variables.js';

export const getVariableValue = (variables: Variables | undefined, name: string): string | undefined => {
  if (!variables) return undefined;
  const variable = variables[name];
  if (typeof variable === 'string') {
    return variable;
  }
  if (Array.isArray(variable)) {
    throw Error('Not yet implemented');
  }
  if (typeof variable.value === 'string') {
    return variable.value;
  }
  if (Array.isArray(variable.value)) {
    throw Error('Not yet implemented');
  }
  return undefined;
};
