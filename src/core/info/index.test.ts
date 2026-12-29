import { vi, beforeEach, describe, expect, it } from 'vite-plus/test';

describe('name', () => {
  beforeEach(() => {
    // Clear the module cache of imported modules in past tests (like vi.doMock()) so they need to be imported again
    // > Otherwise e.g. await import('./info.js') would reuse the previous value
    vi.resetModules();
    // Clear the mock registraction so the real import can be used in tests not mocking it
    vi.doUnmock('../../../package.json');
  });

  it.each([
    { expected: 'mypackage', info: 'default', name: 'mypackage' },
    { expected: 'my-package', info: 'default with -', name: 'my-package' },
    { expected: 'my-scoped-package', info: 'remove scope and path', name: '@scope/my-scoped-package' },
  ])('should extract $expected from $pkgName ($info)', async ({ name, expected }) => {
    // Register a mock for a custom package.json with mocked values
    vi.doMock('../../../package.json', () => ({
      default: { name },
    }));

    const mod = await import('./index.js');
    expect(mod.name).toBe(expected);
  });

  it('should extract for the current package.json the name without scope or path', async () => {
    const mod = await import('./index.js');
    expect(mod.name.includes('/')).toBe(false);
    expect(mod.name.includes('@')).toBe(false);
  });
});
