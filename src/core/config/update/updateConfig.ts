import path from 'path';

import type { CommandOptionsFilter } from '#local-ci/cli/index.js';

import { filterJob } from '../filter/filterJob.js';
import { filterStage } from '../filter/filterStage.js';
import { mergeFilters } from '../filter/mergeFilters.js';
import type { Config, InternalConfig } from '../index.js';
import type { InternalJob, InternalStage } from '../pipeline/pipeline.js';
import { updateJob } from './updateJob.js';

interface UpdateConfigProps {
  config: Config;
  configFile: string;
  cliFilter: CommandOptionsFilter;
  presetName: string;
}

/**
 * Update config to internal config (with unique IDs and commands/properties updated with preset configuration).
 */
export const updateConfig = ({ config, configFile, cliFilter, presetName }: UpdateConfigProps): InternalConfig => {
  const preset = (config.presets && config.presets[presetName]) || {};
  const filter = mergeFilters(preset, cliFilter);

  let indexStage = 1;
  return {
    ...config,
    displayName: config.name ?? `<${(path.basename(configFile), '.json')}>`,
    pipeline: {
      ...config.pipeline,
      internalStages: config.pipeline.stages
        .filter((stage) => filterStage(stage, filter))
        .reduce((internalStages, currStage) => {
          const stageId = `${indexStage}`;
          let indexJob = 1;
          const internalJobs: InternalJob[] = currStage.jobs
            .filter((job) => filterJob(job, filter))
            .reduce((updatedInternalJobs, currJob) => {
              const jobId = `${stageId}.${indexJob}`;
              indexJob++;
              return updatedInternalJobs.concat(updateJob({ job: currJob, jobId, preset, stageId }));
            }, [] as InternalJob[]);

          if (internalJobs.length === 0) {
            return internalStages;
          }
          indexStage++;
          return internalStages.concat({
            ...currStage,
            id: stageId,
            internalJobs,
          });
        }, [] as InternalStage[]),
    },
    preset,
    source: configFile,
  };
};
