import { writeFile } from 'fs/promises';
import { join } from 'path';

import { ConfigT } from '#local-ci/core/config/index.js';
import { name } from '#local-ci/core/info/index.js';

await writeFile(join(import.meta.dirname, '..', `${name}.schema.json`), JSON.stringify(ConfigT, null, 2), 'utf-8');
