import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  timeout: 90_000,
  use: { viewport: { width: 1280, height: 720 }, trace: 'off', actionTimeout: 10_000 },
});
