import { constants } from 'fs';
import { access, readFile } from 'fs/promises';

import { describe, it, expect, vi, beforeEach } from 'vitest';

import { getHooksDir } from './git.js';
import { generateGitHook } from './install.js';
import { getHookInstallOptions } from './installOptions.js';

//#region Automatic mocking
// Traverse and replace all exports of the module
// > all methods (like writeFile) will be replaced with mock functions which return undefined
// > with .mockResolvedValue() / .mockRejectedValue() asynchronous behavior can be simulated
// If a factory function is given
vi.mock('fs/promises');
vi.mock('./git.js');
//#endregion

//#region Factory function mocking
// Provide a function that returns an object which will completely replace the module
vi.mock('fs', () => ({
  constants: { F_OK: 0 },
}));
//#endregion

//#region Type-safe mock references
// Create type-safe references to functions that have already been mocked
const mockedAccess = vi.mocked(access);
const mockedReadFile = vi.mocked(readFile);
const mockedGetHooksDir = vi.mocked(getHooksDir);
//#endregion

describe('getHookInstallOptions', () => {
  const hooksDir = '/fake/hooks';
  const defaultHookName = 'pre-commit';

  beforeEach(() => {
    // Reset call history of all mocks
    vi.clearAllMocks();
    // Specify what value the mocked function should return when being called
    mockedGetHooksDir.mockResolvedValue(hooksDir);
  });

  //#region Return Value
  describe('return value', () => {
    it.each([
      {
        expected: ['create'],
        fileAccess: 'reject',
        fileAccessRead: 'reject',
        hookName: 'post-merge',
        info: 'file does not exist',
      },
      {
        expected: ['append', 'overwrite'],
        fileContent: 'some hook contents without markers',
        hookName: 'pre-commit',
        info: 'file exists without markers',
      },
      {
        expected: ['append', 'overwrite'],
        fileAccessRead: 'reject',
        hookName: 'pre-commit',
        info: 'file exists without read access',
      },
      {
        expected: ['append', 'overwrite', 'update'],
        fileContent: generateGitHook('abc'),
        hookName: 'pre-push',
        info: 'file exists and markers are present',
      },
    ])(
      'should return $expected when $info',
      async ({
        fileAccess = 'resolve',
        fileAccessRead = 'resolve',
        fileContent,
        hookName = defaultHookName,
        expected,
      }) => {
        if (fileAccess === 'reject') {
          mockedAccess.mockRejectedValue(new Error('ENOENT'));
        } else {
          mockedAccess.mockResolvedValue(undefined);
        }

        if (fileAccessRead === 'reject') {
          mockedReadFile.mockRejectedValue(new Error('EACCES'));
        }
        if (fileContent) {
          mockedReadFile.mockResolvedValue(fileContent);
        }

        const result = await getHookInstallOptions(hookName);
        expect(result).toEqual(expected);

        expect(mockedGetHooksDir).toHaveBeenCalled();
        expect(mockedAccess).toHaveBeenCalledWith(expect.stringContaining(hookName), constants.F_OK);
        if (fileContent) {
          expect(mockedReadFile).toHaveBeenCalledWith(expect.stringContaining(hookName), 'utf8');
        }
      },
    );
  });
  //#endregion

  //#region Error Handling
  describe('error handling', () => {
    it('should propagate errors from getHooksDir', async () => {
      const errorMessage = 'No hooks dir';
      mockedGetHooksDir.mockRejectedValue(new Error(errorMessage));
      await expect(getHookInstallOptions('pre-push')).rejects.toThrow(errorMessage);
    });
  });
  //#endregion
});
