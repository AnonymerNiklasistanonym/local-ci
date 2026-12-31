import { type ParseErrorCode, printParseErrorCode, visit } from 'jsonc-parser';

export interface JsoncParserErrorExtended {
  errorCode: ParseErrorCode;
  errorName: string;
  offset: number;
  length: number;
  line: number;
  column: number;
  content: string;
}

/**
 * Parse the jsonc-parser errors into a format that can be more easily printed
 */
export const parseJsoncParserErrors = (raw: string) => {
  const errorsExtended: JsoncParserErrorExtended[] = [];
  visit(raw, {
    onArrayBegin: () => {},
    onArrayEnd: () => {},
    onError: (error, offset, length, startLine, startCharacter) =>
      errorsExtended.push({
        column: startCharacter + 1,
        content: raw.split(/\r\n|\r|\n/)[startLine],
        errorCode: error,
        errorName: printParseErrorCode(error),
        length,
        line: startLine + 1,
        offset,
      }),
    onLiteralValue: () => {},
    onObjectBegin: () => {},
    onObjectEnd: () => {},
    onObjectProperty: () => {},
    onSeparator: () => {},
  });
  return errorsExtended;
};
