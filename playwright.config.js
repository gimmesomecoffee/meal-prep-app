import { defineConfig, devices } from "@playwright/test";

const PORT = 3200;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "api", testMatch: /api\/.*\.spec\.js/ },
    { name: "e2e-desktop", testMatch: /e2e\/.*\.spec\.js/, use: { ...devices["Desktop Chrome"] } },
    { name: "e2e-mobile", testMatch: /e2e\/.*\.spec\.js/, use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `rm -f test.db test.db-shm test.db-wal && npm run build && DB_FILE=test.db npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/api/recipes`,
    reuseExistingServer: false,
    timeout: 240_000,
  },
});
