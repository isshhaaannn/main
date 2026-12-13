import { defineConfig } from "@playwright/test";

// Uses the Chrome already on the computer, against a production build.
export default defineConfig({
  testDir: "e2e",
  use: { baseURL: "http://localhost:4330", channel: "chrome" },
  webServer: { command: "npx next start -p 4330", url: "http://localhost:4330", timeout: 120_000 },
});
