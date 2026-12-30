import { join } from 'path';

import { name } from '#local-ci/core/info/index.js';
import { createJsonSchema } from '#local-ci/core/init/createJsonSchema.js';

const path = join(import.meta.dirname, '..', `${name}.schema.json`);
await createJsonSchema(path);
// oxlint-disable-next-line no-console
console.log(`Created JSON schema: '${path}'`);
