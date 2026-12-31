// fallow-ignore-file unused-file
import { bunPluginPino } from 'bun-plugin-pino';
import type { PluginBuild } from 'esbuild';

import pkg from './package.json' with { type: 'json' };
import { name } from './src/core/info/index.js';

// Create a binary

// CURRENTLY BROKEN IN SOME PARTS
// error: Cannot find module '/$bunfs/root/thread-stream-worker.js'

// bun install
// bun add -d bun-plugin-pino
// bun build.ts

const ignoreReactDevToolsPlugin = {
  name: 'ignore-react-devtools',
  setup(build: PluginBuild) {
    // Intercept import of react-devtools-core and point it to an empty namespace
    build.onResolve({ filter: /^react-devtools-core$/ }, (args) => {
      return { namespace: 'ignore-devtools', path: args.path };
    });
    // Return empty content for modules in that namespace
    build.onLoad({ filter: /.*/, namespace: 'ignore-devtools' }, () => {
      return { contents: 'export default {};', loader: 'js' };
    });
  },
};

for (const config of [
  {
    outdir: `./dist_bun_${name}_v${pkg.version}`,
  } as const,
  {
    compile: { outfile: `./dist_bun/${name}-v${pkg.version}-linux-x64`, target: 'bun-linux-x64' },
  } as const,
  {
    compile: { outfile: `./dist_bun/${name}-v${pkg.version}-win-x64.exe`, target: 'bun-windows-x64' },
  } as const,
  {
    outdir: `./dist_bun_${name}_v${pkg.version}`,
  } as const,
])
  await Bun.build({
    define: {
      __WORKER_PATH__: './workers/worker.js',
      'process.env.NODE_ENV': '"production"',
    },
    entrypoints: ['./src/main.tsx', './src/workers/worker.ts'],
    plugins: [
      bunPluginPino({
        transports: ['pino-pretty', 'pino/file'],
      }),
      ignoreReactDevToolsPlugin,
    ],
    root: './src',
    target: 'bun', // allow Node.js built-in modules,
    // TODO Find a way to build it cross platform or build it at least on Windows
    external: ['ntsuspend'], // platform specific module
    ...config,
  });
