import { defineConfig } from 'vitest/config';
import swc from 'unplugin-swc';

export default defineConfig({
  plugins: [
    swc.vite({
      module: { type: 'es6' },
    }),
  ],
  test: {
    globals: true,
    environment: 'node',
    include: ['test/**/*.spec.ts', 'src/**/*.spec.ts'],
    setupFiles: ['./test/helpers/vitest-setup.ts'],
    globalSetup: ['./vitest.global-setup.ts'],
    testTimeout: 60000,
    hookTimeout: 60000,
  },
});
