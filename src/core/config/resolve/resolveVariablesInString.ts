export const VARIABLE_PREFIX = '${LOCAL_CI:';
export const VARIABLE_POSTFIX = '}';

const VARIABLE_RESOLVER_MATCHER = /\$\{LOCAL_CI:([^}]+)\}/g;

/** Returns either nothing or a value for a given name. */
export type ResolveFunc = (name: string) => string | undefined;

/**
 * Replace every `${LOCAL_CI:NAME}` substring with values using the given function.
 * Throws if value cannot be found.
 */
export const resolveVariablesInString = (input: string, resolveFunc: ResolveFunc): string =>
  input.replace(VARIABLE_RESOLVER_MATCHER, (match, name: string) => {
    const value = resolveFunc(name);
    if (value === undefined) {
      throw Error(`Missing value ${name}`);
    }
    return value ?? match;
  });
