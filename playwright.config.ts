import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  workers: 1,
  use: {
    baseURL: "http://localhost:4173",
    locale: "pt-BR",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "yarn build && yarn preview --host localhost --port 4173 --strictPort",
    url: "http://localhost:4173",
    reuseExistingServer: false,
  },
});
