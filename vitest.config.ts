import {
  availableParallelism,
} from 'node:os';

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
      maxWorkers: Math.min(4, availableParallelism()),
    },
  }),
);
