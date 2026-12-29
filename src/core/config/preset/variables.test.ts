import { describe, it } from 'vite-plus/test';

import { assertValid } from '../utils.test.js';
import { VariablesT, VariableT, type Variable, type Variables } from './variables.js';

describe('Variable', () => {
  it('should accept a string value', () => {
    assertValid(VariableT, 'value' satisfies Variable);
    assertValid(VariableT, {
      value: 'value',
    } satisfies Variable);
    assertValid(VariableT, {
      description: 'description',
      value: 'value',
    } satisfies Variable);
  });

  it('should accept a string array value', () => {
    assertValid(VariableT, [] satisfies Variable);
    assertValid(VariableT, ['value'] satisfies Variable);
    assertValid(VariableT, {
      value: [],
    } satisfies Variable);
    assertValid(VariableT, {
      description: 'description',
      value: [],
    } satisfies Variable);
    assertValid(VariableT, {
      value: ['sda'],
    } satisfies Variable);
    assertValid(VariableT, {
      description: 'description',
      value: ['sda'],
    } satisfies Variable);
  });
});

describe('Variables', () => {
  it('should accept an object of variables', () => {
    assertValid(VariablesT, {} satisfies Variables);
    assertValid(VariablesT, {
      test: 'test',
      testArray: [],
      testArray2: ['test'],
      testObject: { value: 'test' },
      testObject2: { description: 'description', value: 'test' },
      testObjectArray: { value: [] },
      testObjectArray2: { value: ['test'] },
      testObjectArray3: { description: 'description', value: [] },
    } satisfies Variables);
  });
});
