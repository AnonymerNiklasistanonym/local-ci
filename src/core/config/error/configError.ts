import type { TLocalizedValidationError } from 'typebox/error';

import type { JsoncParserErrorExtended } from './parseJsoncParserErrors.js';

export type ConfigErrorType =
  | 'file-ENOENT'
  | 'file-EACCES'
  | 'file-EISDIR'
  | 'parse-error'
  | 'validation-error'
  | 'unknown';

export interface ConfigErrorDetails {
  type: ConfigErrorType;
  message: string;
  typeboxValidationErrors?: TLocalizedValidationError[];
  jsoncParseErrors?: JsoncParserErrorExtended[];
  cause?: Error;
  path: string;
}

export class ConfigError extends Error {
  readonly type: ConfigErrorType;
  readonly path: string;
  readonly typeboxValidationErrors?: TLocalizedValidationError[];
  readonly jsoncParseErrors?: JsoncParserErrorExtended[];
  override readonly cause?: Error;

  constructor(details: ConfigErrorDetails) {
    super(details.message);
    this.name = 'ConfigError';
    this.type = details.type;
    this.path = details.path;
    this.typeboxValidationErrors = details.typeboxValidationErrors;
    this.jsoncParseErrors = details.jsoncParseErrors;
    this.cause = details.cause;
  }
}
