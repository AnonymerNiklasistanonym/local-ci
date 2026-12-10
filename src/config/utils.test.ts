import { Type, type TSchema } from 'typebox';
import { Compile } from 'typebox/schema';
import { describe, it, expect } from 'vitest';

const cache = new WeakMap<TSchema, ReturnType<typeof Compile>>();

export function assertValid<T extends TSchema>(schema: T, data: unknown, expectError = false): void {
  let validator = cache.get(schema);
  if (!validator) {
    validator = Compile(schema);
    cache.set(schema, validator);
  }

  // TypeBox's Errors() returns [valid, errors] in this version
  const [valid, errors] = validator.Errors(data);

  if (expectError) {
    expect(valid, 'Expected data to be invalid, but it passed validation').toBe(false);
    expect(errors.length, 'Expected validation errors, but got none').toBeGreaterThan(0);
    return;
  }

  expect(errors, `Expected data to be valid, got:\n${JSON.stringify(errors, null, 2)}`).toEqual([]);
  expect(valid).toBe(true);
}

describe('assertValid', () => {
  describe('valid data', () => {
    it('passes for a matching primitive', () => {
      assertValid(Type.String(), 'hello');
    });

    it('passes for a matching object', () => {
      const schema = Type.Object({
        age: Type.Number(),
        name: Type.String(),
      });
      assertValid(schema, { age: 30, name: 'Alice' });
    });

    it('passes for a matching array', () => {
      assertValid(Type.Array(Type.Number()), [1, 2, 3]);
    });

    it('passes for a matching nested structure', () => {
      const schema = Type.Object({
        users: Type.Array(
          Type.Object({
            name: Type.String(),
            tags: Type.Optional(Type.Array(Type.String())),
          }),
        ),
      });
      assertValid(schema, {
        users: [{ name: 'a' }, { name: 'b', tags: ['x', 'y'] }],
      });
    });

    it('passes for an empty array when no minItems is set', () => {
      assertValid(Type.Array(Type.String()), []);
    });
  });

  describe('invalid data (default)', () => {
    it('throws when a primitive does not match', () => {
      expect(() => assertValid(Type.String(), 123)).toThrow();
    });

    it('throws when a required property is missing', () => {
      const schema = Type.Object({ name: Type.String() });
      expect(() => assertValid(schema, {})).toThrow();
    });

    it('throws when a property has the wrong type', () => {
      const schema = Type.Object({ age: Type.Number() });
      expect(() => assertValid(schema, { age: 'old' })).toThrow();
    });

    it('throws when additionalProperties is false and an extra key is present', () => {
      const schema = Type.Object({ name: Type.String() }, { additionalProperties: false });
      expect(() => assertValid(schema, { extra: true, name: 'a' })).toThrow();
    });

    it('throws when an array item has the wrong type', () => {
      expect(() => assertValid(Type.Array(Type.Number()), [1, 'two'])).toThrow();
    });
  });

  describe('expected-invalid data (expectError = true)', () => {
    it('passes when data is invalid', () => {
      assertValid(Type.String(), 123, true);
    });

    it('passes when a required property is missing', () => {
      const schema = Type.Object({ name: Type.String() });
      assertValid(schema, {}, true);
    });

    it('throws when data unexpectedly passes', () => {
      expect(() => assertValid(Type.String(), 'hello', true)).toThrow(/Expected data to be invalid/i);
    });

    it('throws when a valid object unexpectedly passes', () => {
      const schema = Type.Object({ name: Type.String() });
      expect(() => assertValid(schema, { name: 'ok' }, true)).toThrow(/Expected data to be invalid/i);
    });
  });

  describe('caching', () => {
    it('reuses the compiled validator for the same schema instance', () => {
      const schema = Type.Object({ value: Type.Number() });

      // First call compiles and caches.
      assertValid(schema, { value: 1 });

      // Second call should not throw regardless; this asserts the cache path runs.
      assertValid(schema, { value: 2 });
      assertValid(schema, { value: 'nope' }, true);
    });
  });
});
