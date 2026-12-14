import {
  availableParallelism,
} from 'node:os';
import {
  env,
} from 'node:process';

import {
  defineConfig,
  mergeConfig,
} from 'vitest/config';

import {
  default as viteConfig,
} from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      // Physical simulation tests compete for CPU when every host core spawns a worker.
      // Keep the same workload reproducible on development machines and smaller CI runners.
      // Match the single-worker CI matrix in the full verify command too.
      maxWorkers: env.CI ? 1 : Math.min(4, availableParallelism()),
    },
  }),
);
