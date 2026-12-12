#!/usr/bin/env node

import { command } from '#local-ci/cli/index.js';

if (import.meta.main) {
  await command.parseAsync(process.argv);
}
