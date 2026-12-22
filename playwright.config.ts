import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  workers: 1,
  use: { baseURL: 'http://localhost:5181', channel: 'chrome', viewport: { width: 1440, height: 900 }, launchOptions: { args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } },
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:5181', reuseExistingServer: false, timeout: 120_000 },
});
