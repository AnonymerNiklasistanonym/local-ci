import type { CommandOptionsFilter } from '#local-ci/cli/index.js';

export const mergeFilters = (a: CommandOptionsFilter = {}, b: CommandOptionsFilter = {}): CommandOptionsFilter => {
  return {
    also: [...(a.also ?? []), ...(b.also ?? [])],
    only: [...(a.only ?? []), ...(b.only ?? [])],
    skip: [...(a.skip ?? []), ...(b.skip ?? [])],
  };
};
