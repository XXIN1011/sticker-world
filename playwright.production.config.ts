import { defineConfig, devices } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4181/sticker-demo/corner/'
export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results/production',
  testMatch: '**/production.spec.ts',
  use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL, trace: 'retain-on-failure' },
  webServer: { command: 'npm run preview -- --host 127.0.0.1 --port 4181 --base /sticker-demo/corner/ --strictPort --bypass-lock', url: baseURL },
})
