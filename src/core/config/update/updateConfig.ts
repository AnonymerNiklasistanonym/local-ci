import path from 'path';

import type { CommandOptionsFilter } from '#local-ci/cli/index.js';

import { filterJob } from '../filter/filterJob.js';
import { filterStage } from '../filter/filterStage.js';
import type { Config, InternalConfig } from '../index.js';
import type { InternalJob, InternalStage } from '../pipeline/pipeline.js';
import { updateJob } from './updateJob.js';
import { updatePreset } from './updatePreset.js';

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
  const preset = updatePreset({ cliFilter, preset: (config.presets && config.presets[presetName]) || {} });

  let indexStage = 1;
  return {
    ...config,
    displayName: config.name ?? `<${(path.basename(configFile), '.json')}>`,
    pipeline: {
      ...config.pipeline,
      internalStages: config.pipeline.stages
        .filter((stage) => filterStage(stage, preset))
        .reduce((internalStages, currStage) => {
          const stageId = `${indexStage}`;
          let indexJob = 1;
          const internalJobs: InternalJob[] = currStage.jobs
            .filter((job) => filterJob(job, preset, currStage))
            .reduce((updatedInternalJobs, currJob) => {
              const jobId = `${stageId}.${indexJob}`;
              indexJob++;
              return updatedInternalJobs.concat(updateJob({ job: currJob, jobId, preset, stageId }));
            }, [] as InternalJob[]);
          if (internalJobs.length === 0) {
            // Discard stages with no jobs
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
