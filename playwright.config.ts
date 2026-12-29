import { defineConfig } from "@playwright/test";
import "dotenv/config";
const writing = process.env.E2E_WRITE === "1";
if (writing) {
  const db = new URL(process.env.DATABASE_URL!);
  if (db.hostname !== "127.0.0.1" || !/^\/ari_test_\d+$/.test(db.pathname))
    throw Error("Escrita exige base de teste local ari_test_NUMERO");
}
const baseURL = writing ? "http://127.0.0.1:3018" : "http://127.0.0.1:3002";
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  timeout: 60000,
  expect: { timeout: 15000 },
  use: { baseURL, channel: "chrome", reducedMotion: "reduce" },
  webServer: {
    command: writing
      ? "npm start -- -H 127.0.0.1 -p 3018"
      : "npm run dev -- -H 127.0.0.1",
    url: baseURL,
    reuseExistingServer: !writing,
    timeout: 120000,
  },
});
