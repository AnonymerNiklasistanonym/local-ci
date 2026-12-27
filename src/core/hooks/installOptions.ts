import { access, constants, readFile } from 'fs/promises';
import { join } from 'path';

import { getHooksDir } from './git.js';
import { GIT_HOOK_BLOCK } from './install.js';

export type InstallHookOption = 'append' | 'create' | 'overwrite' | 'update';

/**
 * Return what options to install the hook can be applied
 * @param name Name of the hook
 * @returns List of install options
 */
export const getHookInstallOptions = async (name: string): Promise<InstallHookOption[]> => {
  const hooksDir = await getHooksDir();
  const filePath = join(hooksDir, name);
  const installOptions: InstallHookOption[] = [];

  try {
    await access(filePath, constants.F_OK);
    installOptions.push('append');
    installOptions.push('overwrite');
  } catch {
    installOptions.push('create');
  }

  try {
    // Check if markers can be found
    const contents = await readFile(join(hooksDir, name), 'utf8');
    GIT_HOOK_BLOCK.lastIndex = 0;
    if (GIT_HOOK_BLOCK.test(contents)) {
      installOptions.push('update');
    }
  } catch {
    // Nothing
  }

  return installOptions;
};
