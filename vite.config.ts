import { defineConfig } from 'vite-plus';
import { defineConfig as defineConfigTsdown } from 'vite-plus/pack';

export default defineConfig({
  fmt: {
    endOfLine: 'lf',
    printWidth: 120,
    semi: true,
    singleQuote: true,
    sortImports: true,
    tabWidth: 2,
    trailingComma: 'all',
  },
  lint: {
    categories: {
      correctness: 'error',
      suspicious: 'warn',
    },
    ignorePatterns: ['**/node_modules/**', '**/dist/**', 'build.ts'],
    jsPlugins: [
      {
        name: 'vite-plus',
        specifier: 'vite-plus/oxlint-plugin',
      },
    ],
    options: {
      typeAware: true,
      typeCheck: true,
    },
    plugins: ['typescript', 'unicorn', 'react'],
    rules: {
      'no-console': 'error',
      'prefer-const': 'error',
      'react/react-in-jsx-scope': 'off',
      'sort-keys': 'error',
      'typescript/no-explicit-any': 'error',
      'typescript/no-floating-promises': ['error', { ignoreIIFE: true }],
      'typescript/switch-exhaustiveness-check': 'error',
      'vite-plus/prefer-vite-plus-imports': 'error',
    },
  },
  pack: defineConfigTsdown({
    // Clean output directory before build
    clean: true,
    define: {
      // Change the location of the worker since it is its own bundled file
      __WORKER_PATH__: JSON.stringify('./worker.mjs'),
      // Enable to detect that this is a production build
      'process.env.NODE_ENV': '"production"',
    },
    entry: {
      cli: 'src/main.tsx',
      worker: 'src/workers/worker.ts',
    },
    // Enable minification for production
    minify: true,
    // Generate source maps
    //sourcemap: true,
  }),
});
