import { readFile } from 'fs/promises';

import { type ParseError as JsoncParseError, parse } from 'jsonc-parser';
import Compile from 'typebox/compile';

import { ConfigError } from './error/configError.js';
import { parseJsoncParserErrors } from './error/parseJsoncParserErrors.js';
import { type Config, ConfigT } from './index.js';

const isErrnoException = (err: unknown): err is NodeJS.ErrnoException =>
  typeof err === 'object' && err !== null && 'code' in err;

export const readConfigFile = async (path: string): Promise<Config> => {
  try {
    const validator = Compile(ConfigT);
    const raw = await readFile(path, 'utf-8');
    const jsoncParseErrors: JsoncParseError[] = [];
    const data = parse(raw, jsoncParseErrors, { allowTrailingComma: true });
    if (jsoncParseErrors.length > 0) {
      throw new ConfigError({
        jsoncParseErrors: parseJsoncParserErrors(raw),
        message: 'The config file could not be parsed',
        path,
        type: 'parse-error',
      });
    }
    if (validator.Check(data)) {
      return data;
    }
    throw new ConfigError({
      message: 'The config file does not match the expected structure',
      path,
      type: 'validation-error',
      typeboxValidationErrors: validator.Errors(data),
    });
  } catch (err) {
    if (err instanceof ConfigError) {
      throw err;
    }
    if (err instanceof SyntaxError) {
      throw new ConfigError({
        cause: err,
        message: 'The config file could not be parsed',
        path,
        type: 'parse-error',
      });
    }
    if (err instanceof Error && 'code' in err) {
      const code = isErrnoException(err) ? err.code : undefined;
      if (code === 'ENOENT') {
        throw new ConfigError({
          cause: err,
          message: 'The config file could not be found',
          path,
          type: 'file-ENOENT',
        });
      } else if (code === 'EACCES') {
        throw new ConfigError({
          cause: err,
          message: 'The config file could not be accessed because of missing permissions',
          path,
          type: 'file-EACCES',
        });
      } else if (code === 'EISDIR') {
        throw new ConfigError({
          cause: err,
          message: 'The provided config file path is a directory',
          path,
          type: 'file-EISDIR',
        });
      }
    }
    throw new ConfigError({
      cause: err instanceof Error ? err : Error(JSON.stringify(err)),
      message: 'The config file could not be parsed for unknown reasons',
      path,
      type: 'unknown',
    });
  }
};
