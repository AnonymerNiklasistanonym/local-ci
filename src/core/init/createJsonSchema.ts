import { writeFile } from 'fs/promises';

import { ConfigT } from '#local-ci/core/config/index.js';

export const createJsonSchema = async (path: string) => {
  await writeFile(path, JSON.stringify(ConfigT, null, 2), 'utf-8');
};
