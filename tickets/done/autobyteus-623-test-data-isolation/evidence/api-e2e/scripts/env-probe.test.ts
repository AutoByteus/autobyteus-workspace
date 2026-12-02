// API/E2E temporary probe (autobyteus-623 AC-001): which of the parent's variables this file sees after the setup.
// Records presence only, never a value. Removed after the run.
import { it } from "vitest";
const NAMES = ["DATABASE_URL", "DB_TYPE", "APP_ENV", "ENABLE_X", "AUTOBYTEUS_DATA_DIR", "AUTOBYTEUS_MEMORY_DIR",
  "AUTOBYTEUS_AGENT_PACKAGE_ROOTS", "AUTOBYTEUS_SERVER_HOST", "AUTOBYTEUS_E2E_MODEL", "AUTOBYTEUS_LIVE_STRICT",
  "AUTOBYTEUS_VOICE_INPUT_REAL_E2E", "AUTOBYTEUS_EXTENSIONS_CATALOG_URL", "AUTOBYTEUS_TEST_PROBE_KNOB", "RUN_AGY_FAILURE_E2E",
  "OPENAI_API_KEY"];
it("reports what it sees", () => {
  console.log("ENV_PROBE " + JSON.stringify({ file: import.meta.url.split("/tests/")[1], seen: Object.fromEntries(NAMES.map((n) => [n, n in process.env])), databaseUrlFromParent: (process.env.DATABASE_URL ?? "").includes("made-up-live"), databaseUrlTail: (process.env.DATABASE_URL ?? "").split("/").slice(-3).join("/") }));
});
