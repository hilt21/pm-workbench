import { defineConfig } from '@playwright/test';

const reviewPreview = process.env.PMW_REVIEW_PREVIEW !== '0';

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://127.0.0.1:4321', viewport: { width: 360, height: 800 } },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4321 --ignore-lock',
    env: { PMW_REVIEW_PREVIEW: reviewPreview ? '1' : '0', ASTRO_TELEMETRY_DISABLED: '1' },
    url: 'http://127.0.0.1:4321/pm-workbench/',
    reuseExistingServer: false,
  },
});
