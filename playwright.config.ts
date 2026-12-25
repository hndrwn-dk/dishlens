import { defineConfig, devices } from '@playwright/test';

const APP = 'http://127.0.0.1:3100';
const FAKE_AI = 'http://127.0.0.1:4100';

// Tests a production build: run `npm run build` first. The AI service is always the fake one.
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'line',
  use: { baseURL: APP, trace: 'off' },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    { name: 'tablet', use: { ...devices['Desktop Chrome'], viewport: { width: 820, height: 1180 }, hasTouch: true } },
    { name: 'laptop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: [
    { command: 'node tests/e2e/fake-ai.mjs', url: `${FAKE_AI}/health` },
    {
      command: 'npm run start -- -p 3100 -H 127.0.0.1',
      url: APP,
      env: { OPENAI_BASE_URL: `${FAKE_AI}/v1`, OPENAI_API_KEY: 'test-only' },
    },
  ],
});
