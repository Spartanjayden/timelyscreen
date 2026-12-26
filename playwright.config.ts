import { defineConfig } from '@playwright/test'

// Runs the production build against the local Supabase stack and a stand-in for Stripe's API.
// Start the stack first: npx supabase start
export const env = {
  NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH', // the public default of every local stack
  SITE_URL: 'http://localhost:3100',
  STRIPE_SECRET_KEY: 'sk_test_local_stand_in',
  STRIPE_API_BASE: 'http://127.0.0.1:3199',
  META_PIXEL_ID: '1234567890',
  META_CAPI_TOKEN: 'local_stand_in',
  META_API_BASE: 'http://127.0.0.1:3199/meta',
  COUNT_VISITS: '1',
  NEXT_TELEMETRY_DISABLED: '1',
}
/** BROWSER=firefox or webkit runs the same tests there. Desktop WebKit is not an iPhone. */
const browser = (process.env.BROWSER ?? 'chromium') as 'chromium' | 'firefox' | 'webkit'
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  workers: 3,
  // Playwright's Linux WebKit sometimes fails to play any sound, on a bare page too. A retry is listed as “flaky”.
  retries: process.env.BROWSER === 'webkit' ? 2 : 0,
  fullyParallel: true,
  reporter: [['list']],
  use: { actionTimeout: 10_000, navigationTimeout: 15_000, baseURL: env.SITE_URL, viewport: { width: 1280, height: 800 }, browserName: browser, launchOptions: browser === 'chromium' ? { args: ['--mute-audio'] } : {} },
  // The earlier modes are off for new customers, but people who have one must still be looked after. Those
  // tests run with the modes switched on; then they go off again, and the lockdown is tested as customers get it.
  projects: [
    { name: 'modes-on', testMatch: /modes\.on\.ts/ },
    { name: 'earlier', testIgnore: /lockdown\.spec\.ts/, dependencies: ['modes-on'] },
    { name: 'lockdown-before', testMatch: /lockdown\.before\.ts/, dependencies: ['earlier'], teardown: 'lockdown-after' },
    { name: 'lockdown', testMatch: /lockdown\.spec\.ts/, dependencies: ['lockdown-before'] },
    { name: 'lockdown-after', testMatch: /lockdown\.after\.ts/ },
  ],
  webServer: [
    { command: 'node tests/e2e/stripe-stand-in.mjs', port: 3199, reuseExistingServer: true },
    { command: 'npm run build && npm run start -- -p 3100', url: env.SITE_URL, env, reuseExistingServer: true, timeout: 180_000 },
  ],
})
