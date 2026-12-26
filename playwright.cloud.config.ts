import { defineConfig } from '@playwright/test';
import base from './playwright.config';

const stamp = Date.now();
const server = (port: number, limit: number) => ({
  command: `wrangler dev --local --ip 127.0.0.1 --port ${port} --inspector-port ${port + 1000} --var DAILY_TABLES:${limit} --persist-to .wrangler/test-${stamp}-${port}`,
  url: `http://127.0.0.1:${port}`, reuseExistingServer: false, timeout: 120_000,
  env: { WRANGLER_SEND_METRICS: 'false' },
});

export default defineConfig({
  testDir: base.testDir, timeout: base.timeout, expect: base.expect, workers: 1,
  grep: /@cloud|a friend sees the host|a friend follows the story|a friend who reloads|tapping twice to sit down/,
  use: { ...base.use, baseURL: 'http://127.0.0.1:8787' },
  webServer: [server(8787, 24), server(8788, 1)],
});
