import { defineConfig, devices } from '@playwright/test'

const port = 3210
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 3,
  timeout: 90_000, // the characters are slow to draw without a graphics card
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
    // Software WebGL, so the characters draw on machines with no graphics card
    launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  // Tests the real build, with no AI key: everything has to work without it
  webServer: { command: `npm run start -- -p ${port}`, port, env: { OPENROUTER_API_KEY: '' }, reuseExistingServer: !process.env.CI },
})
