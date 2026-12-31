import { Argument, Command, Option } from 'commander';
import { pino, type LevelWithSilent } from 'pino';

import { name } from '#local-ci/core/info/index.js';
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from '#local-ci/i18n/index.js';
import pkg from '#root/package.json' with { type: 'json' };

import { handleCliArgs } from './handleCliArgs.js';

export const MODES = ['init', 'info', 'run', 'hooks'] as const;
export type Mode = (typeof MODES)[number];

export interface CommandOptionsFilter {
  /** Allowlist (like specifying that only a select stage with the name 'test' should be run) */
  only?: string[];
  /** Blocklist (like specifying that the stage 'build' should not be run) */
  skip?: string[];
  /** Extend allowlist (like also running optional jobs) */
  also?: string[];
}

export interface CommandOptions extends CommandOptionsFilter {
  config: string;
  fullscreen: boolean;
  interactive: boolean | 'error' | 'fail' | 'warning';
  language: (typeof SUPPORTED_LANGUAGES)[number];
  logDir?: string;
  logLevelConsole: LevelWithSilent;
  logLevelFile: LevelWithSilent;
  preset: string;
  timestamps: boolean;
  verbose: boolean;
}

export interface CommandReturnValueAdditionalOutput {
  exitCode: number;
  additionalOutput?: () => string;
}

export interface CommandReturnValueError {
  error: Error;
}

export type CommandReturnValue = CommandReturnValueError | CommandReturnValueAdditionalOutput;

export const command = new Command()
  .name(pkg.name)
  .version(pkg.version)
  .description(pkg.description)
  .addArgument(new Argument('[mode]', 'what should be done').choices(MODES).default('run' satisfies Mode))
  .option('-f, --fullscreen', 'render in fullscreen (clears screen on exit)', false)
  .addOption(
    new Option('-i, --interactive [when]', 'do not close the program if the pipeline has finished')
      .choices(['warning', 'fail', 'error'])
      .default(false),
  )
  .option('-t, --timestamps', 'show timestamps in logs', false)
  .option('-p, --preset <preset>', `select a preset from the ${name} config`, 'default')
  .option('-v, --verbose', 'show extra info', false)
  .addOption(
    new Option(
      '--log-level-console <level>',
      'set a custom log level for the console logger (set to silent during fullscreen)',
    )
      .choices(Object.values(pino.levels.labels))
      .default('fatal'),
  )
  .addOption(
    new Option(
      '--log-level-file <level>',
      'set a custom log level for the file logger (only enabled if a log directory is given)',
    )
      .choices(Object.values(pino.levels.labels))
      .default('debug'),
  )
  .option('--log-dir <path>', 'directory in which the logs should be written to or no logs', undefined)
  .addOption(
    new Option('--language <lang>', 'set display language').choices(SUPPORTED_LANGUAGES).default(DEFAULT_LANGUAGE),
  )
  .option('--config <path>', `path to your ${name} config`, `.${name}.json`)
  .option('--only <stages/labels...>', 'only run specific stages (test) or labels (:test) [allowlist]')
  .option('--skip <stages/labels...>', 'exclude specific stages (build) or labels (:test) [blocklist]')
  .option('--also <stages/labels...>', 'also run specific stages (build) or labels (:fix)')
  .action(handleCliArgs);
