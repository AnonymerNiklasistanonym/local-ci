import { defineConfig } from 'fallow/config';

export default defineConfig({
  health: {
    thresholdOverrides: [
      {
        files: ['src/cli/handleCliArgs.tsx'],
        functions: ['handleCliArgs'],
        maxUnitSize: 70,
        reason: 'CLI argument handling intentionally centralized',
      },
    ],
  },
  // Bun build
  ignoreDependencies: ['bun-plugin-pino', 'esbuild'],
});
