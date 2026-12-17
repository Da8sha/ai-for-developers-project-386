import { defineConfig } from "@playwright/test";

const e2ePort = Number(process.env.E2E_PORT ?? 3100);

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30_000,
  fullyParallel: true,
  retries: 0,
  use: {
    baseURL: `http://127.0.0.1:${e2ePort}`,
    trace: "on-first-retry",
  },
  // Backend раздаёт собранный dist/ и /api с одного origin.
  // Playwright ждёт именно /health, поэтому тесты не стартуют раньше готовности.
  // Собранный dist должен существовать (npm run build / этап check-full).
  webServer: {
    command: "npx tsx server/index.ts",
    env: { PORT: String(e2ePort) },
    url: `http://127.0.0.1:${e2ePort}/health`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
