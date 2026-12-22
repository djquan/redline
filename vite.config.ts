import { defineConfig } from 'vitest/config';

export default defineConfig({
  server: { port: 5180, strictPort: true },
  preview: { port: 5181, strictPort: true, allowedHosts: ['.ts.net'] },
  build: { chunkSizeWarningLimit: 1200 },
  test: { include: ['tests/rules/**/*.test.ts'] },
});
