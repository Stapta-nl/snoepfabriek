import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  timeout: 90_000,
  use: { viewport: { width: 1280, height: 720 }, trace: 'off',
    // GitHub's machines come with Chrome, which avoids a slow and unreliable download.
    channel: process.env.CI ? 'chrome' : undefined,
    actionTimeout: 10_000 },
});
