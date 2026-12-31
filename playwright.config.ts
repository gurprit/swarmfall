import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
export default defineConfig({
  webServer: [
    {
      command: "vite preview --host 127.0.0.1 --port 4201 --strictPort",
      url: "http://127.0.0.1:4201",
    },
    { command: "peerjs --host 127.0.0.1 --port 4202", port: 4202 },
  ],
  testMatch: "**/*.e2e.ts",
  use: {
    launchOptions: {
      executablePath: existsSync("/usr/bin/chromium")
        ? "/usr/bin/chromium"
        : undefined,
    },
  },
});
