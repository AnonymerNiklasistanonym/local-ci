import path from 'path';

import type { CommandOptionsFilter } from '#local-ci/cli/index.js';

import type { Config, InternalConfig } from './index.js';
import type { Job } from './pipeline/job/job.js';
import type { InternalJob, InternalStage } from './pipeline/pipeline.js';
import type { Stage } from './pipeline/stage/stage.js';
import { resolvePlatformCommands } from './variableResolver.js';

// TODO Implement name base filtering like label or job name
const LABEL_PREFIX = ':';

export const isLabel = (a: string) => a.startsWith(LABEL_PREFIX);
export const isNotALabel = (a: string) => !isLabel(a);

const filterStage = (stage: Stage, { also, skip }: CommandOptionsFilter): boolean => {
  const alsoLabels = also?.filter((a) => a.startsWith(LABEL_PREFIX));
  const allowLabel = stage.labels?.some((label) => alsoLabels?.includes(LABEL_PREFIX + label));

  const skipLabels = skip?.filter((a) => a.startsWith(LABEL_PREFIX));
  const skipLabel = stage.labels?.some((label) => skipLabels?.includes(LABEL_PREFIX + label));

  const skipStages = skip?.filter((a) => !a.startsWith(LABEL_PREFIX));
  const skipStage = stage.name && skipStages?.includes(stage.name);

  // TODO Other cases

  if (stage.optional) {
    if (!allowLabel) {
      return false;
    }
  }
  if (skipLabel || skipStage) {
    return false;
  }
  return true;
};

const filterJob = (job: Job, { also, skip }: CommandOptionsFilter): boolean => {
  const alsoLabels = also?.filter((a) => a.startsWith(LABEL_PREFIX));
  const allowLabel = job.labels?.some((label) => alsoLabels?.includes(LABEL_PREFIX + label));

  const skipLabels = skip?.filter((a) => a.startsWith(LABEL_PREFIX));
  const skipLabel = job.labels?.some((label) => skipLabels?.includes(LABEL_PREFIX + label));

  const skipJobs = skip?.filter((a) => !a.startsWith(LABEL_PREFIX));
  const skipJob = job.name && skipJobs?.includes(job.name);

  // TODO Other cases

  if (job.optional) {
    if (!allowLabel) {
      return false;
    }
  }
  if (skipLabel || skipJob) {
    return false;
  }
  return true;
};

const mergeFilters = (a: CommandOptionsFilter = {}, b: CommandOptionsFilter = {}): CommandOptionsFilter => {
  return {
    also: [...(a.also ?? []), ...(b.also ?? [])],
    only: [...(a.only ?? []), ...(b.only ?? [])],
    skip: [...(a.skip ?? []), ...(b.skip ?? [])],
  };
};

/**
 * Parse config to include stage and job IDs and filter what jobs should be executed
 */
export const updateConfigFile = (
  config: Config,
  configFile: string,
  cliFilter: CommandOptionsFilter,
  presetName: string,
): InternalConfig => {
  const preset = (config.presets && config.presets[presetName]) || undefined;
  const filter = mergeFilters(preset, cliFilter);

  let indexStage = 1;
  return {
    ...config,
    displayName: config.name ?? `<${(path.basename(configFile), '.json')}>`,
    pipeline: {
      ...config.pipeline,
      stages: config.pipeline.stages
        .filter((stage) => filterStage(stage, filter))
        .reduce((internalStages, currStage) => {
          const stageId = `${indexStage}`;
          let indexJob = 1;
          const jobs = currStage.jobs
            .filter((job) => filterJob(job, filter))
            .reduce((internalJobs, currJob) => {
              const jobId = `${stageId}.${indexJob}`;
              indexJob++;
              return internalJobs.concat({
                ...currJob,
                commands: resolvePlatformCommands(currJob.commands, (name) => {
                  if (
                    preset &&
                    preset.variables &&
                    name in preset.variables &&
                    // In the future variables or stuff may be supported
                    typeof preset.variables[name] === 'string'
                  ) {
                    return preset.variables[name];
                  }
                  return undefined;
                }),
                id: jobId,
                stageId,
              });
            }, [] as InternalJob[]);

          if (jobs.length === 0) {
            return internalStages;
          }
          indexStage++;

          return internalStages.concat({
            ...currStage,
            id: stageId,
            jobs,
          });
        }, [] as InternalStage[]),
    },
    source: configFile,
  };
};
