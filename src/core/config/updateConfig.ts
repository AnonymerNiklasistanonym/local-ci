import path from 'path';

import type { CommandOptionsFilter } from '#local-ci/cli/index.js';

import type { Config, InternalConfig } from './index.js';
import type { Job } from './pipeline/job/job.js';
import type { InternalJob, InternalStage } from './pipeline/pipeline.js';
import type { Stage } from './pipeline/stage/stage.js';
import { resolvePlatformCommands } from './variableResolver.js';

// TODO Implement name base filtering like label or job name
const STAGE_PREFIX = '#';
const LABEL_PREFIX = ':';

export const isLabel = (a: string) => a.startsWith(LABEL_PREFIX);
export const isNotALabel = (a: string) => !isLabel(a);

const filterStage = (stage: Stage, { also, skip }: CommandOptionsFilter): boolean => {
  const alsoLabels = also?.filter((a) => a.startsWith(LABEL_PREFIX));
  const allowLabel = stage.labels?.some((label) => alsoLabels?.includes(LABEL_PREFIX + label));

  const skipLabels = skip?.filter((a) => a.startsWith(LABEL_PREFIX));
  const skipLabel = stage.labels?.some((label) => skipLabels?.includes(LABEL_PREFIX + label));

  const skipStages = skip?.filter((a) => a.startsWith(STAGE_PREFIX));
  const skipStage = stage.name && skipStages?.includes(`${STAGE_PREFIX}${stage.name}`);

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

  const skipJobs = skip?.filter((a) => !a.startsWith(STAGE_PREFIX) && !a.startsWith(LABEL_PREFIX));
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

/**
 * Parse config to include stage and job IDs and filter what jobs should be executed
 */
export const updateConfigFile = (config: Config, configFile: string, filter: CommandOptionsFilter): InternalConfig => {
  // TODO Extend config with unique ID
  // TODO Filter config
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
                    config?.presets?.length &&
                    config.presets.length > 0 &&
                    // TODO What is the current preset?
                    config.presets[0].variables &&
                    name in config.presets[0].variables &&
                    // TODO Just for testing
                    typeof config.presets[0].variables[name] === 'string'
                  ) {
                    return config.presets[0].variables[name];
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
