import { defineConfig } from '@playwright/test';

const angle = process.platform === 'darwin' ? 'metal' : 'vulkan';

export default defineConfig({
  testDir: 'tests/e2e',
  grepInvert: /@cloud/,
  // Hosted runners draw WebGL on the CPU. Loading a saved fight or walking
  // across camp can take longer than Playwright's five-second assertion window.
  expect: { timeout: process.env.GITHUB_ACTIONS ? 20_000 : 5_000 },
  timeout: process.env.GITHUB_ACTIONS ? 180_000 : 120_000,
  workers: 1,
  use: { baseURL: 'http://localhost:5181', channel: 'chrome', viewport: { width: 1440, height: 900 }, launchOptions: { args: ['--ignore-gpu-blocklist', `--use-angle=${angle}`, '--enable-unsafe-swiftshader'] } },
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:5181', reuseExistingServer: false, timeout: 120_000 },
});
