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
    // File exists
    await access(filePath, constants.F_OK);
  } catch {
    installOptions.push('create');
  }

  try {
    // File can be written to
    await access(filePath, constants.W_OK);
    installOptions.push('overwrite');
    installOptions.push('append');
  } catch {
    // File may not be readable
  }

  try {
    // File can be read and written to
    await access(filePath, constants.R_OK | constants.W_OK);
    // Check if markers can be found
    const contents = await readFile(join(hooksDir, name), 'utf8');
    const markerMatch = contents.match(GIT_HOOK_BLOCK);
    if (!markerMatch) {
      installOptions.push('update');
    }
  } catch {
    // File may not be readable
  }

  return installOptions;
};
