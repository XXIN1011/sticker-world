import { defineConfig, devices } from '@playwright/test'
const baseURL = 'http://127.0.0.1:4286/demo/kits/'
export default defineConfig({
  testDir: '.', testMatch:'**/sixth.spec.ts', timeout:90000, workers:1,
  use:{baseURL,reducedMotion:'reduce'},
  projects: [
    {name:'desktop',use:devices['Desktop Chrome']},
    {name:'touch',use:devices['Pixel 7']},
  ],
  webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4286 --base /demo/kits/ --strictPort --bypass-lock',
    cwd:process.cwd(),url:baseURL},
})
