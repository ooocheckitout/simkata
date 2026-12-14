import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://127.0.0.1:5199' },
  webServer: [
    { command: 'firebase emulators:start --only auth,firestore', url: 'http://127.0.0.1:9099', reuseExistingServer: false, timeout: 120_000 },
    { command: 'npx vite --host 127.0.0.1 --port 5199 --strictPort --bypass-lock', url: 'http://127.0.0.1:5199', reuseExistingServer: false },
  ],
})
