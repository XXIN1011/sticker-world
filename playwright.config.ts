import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results/dev',
  testIgnore: '**/production.spec.ts',
  timeout: 60_000,
  workers: 4,
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', testIgnore: '**/{production,webkit}.spec.ts', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', testIgnore: '**/{production,webkit}.spec.ts', use: { ...devices['Pixel 7'] } },
    { name: 'iphone-webkit', testMatch: '**/webkit.spec.ts', use: { ...devices['iPhone 15'], browserName: 'webkit' } },
  ],
  webServer: { timeout: 240_000, command: 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort', url: 'http://127.0.0.1:4173', reuseExistingServer: !process.env.CI },
})
