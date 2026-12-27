/**
 * The BUILT server (`dist/app.js`) on its own data folder with the test's stand-in vendor programs, for the account tests
 * that need a process of their own (autobyteus-498, autobyteus-979). It sends nothing outside the machine: a check reads
 * the vendors' newest versions from the Settings probe's stand-in, loaded into the server; Prisma's own version check is
 * off; the list of extensions is at a closed local port. Prerequisite: pnpm -C autobyteus-server-ts build.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { removeOwnedTestRuntime, startBuiltTestServer, testRuntimeRoot } from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { createGraphqlClient, fakeRuntimeState, type prepareFakeRuntimes } from "./agent-runtimes-e2e-harness.js";
import { runtimeAccountsClient } from "./runtime-accounts-e2e-node.js";

/** What every vendor's stand-in source names as its newest version. */
export const NEWEST_VENDOR_VERSION = "99.0.0";

const vendorSources = pathToFileURL(path.resolve(import.meta.dirname, "../../../../autobyteus-web/tests/e2e/fixtures/agent-runtimes-vendor-sources.mjs"));

/**
 * `start` and `restart` answer the page's client of the process that runs then; `restart` is a new process on the same
 * data, as a person restarting the app, whose Agent Runtimes page nobody has opened. `kinds`: the runtimes whose reading
 * a `recheck` waits for.
 */
export const builtRuntimeAccountsNode = (fake: ReturnType<typeof prepareFakeRuntimes>, label: string, kinds: readonly string[]) => {
  const states = fakeRuntimeState(fake.stateDir);
  const runtimeRoot = path.join(testRuntimeRoot, `${label}-${process.pid}-${Date.now()}`);
  const vendorAnswers = path.join(fake.root, "vendor-sources.json");
  let server: Awaited<ReturnType<typeof startBuiltTestServer>> | undefined;

  const launch = async () => {
    server = await startBuiltTestServer({ runtimeRoot, environment: {
      HOME: fake.root, PATH: fake.binDir + ":" + process.env.PATH, DISPLAY: ":42", CODEX_HOME: fake.root + "/codex",
      CLAUDE_CONFIG_DIR: process.env.CLAUDE_CONFIG_DIR, FAKE_RUNTIME_STATE_DIR: fake.stateDir,
      CODEX_APP_SERVER_COMMAND: process.env.CODEX_APP_SERVER_COMMAND, CLAUDE_CODE_EXECUTABLE_PATH: process.env.CLAUDE_CODE_EXECUTABLE_PATH,
      ANTIGRAVITY_CLI_COMMAND: process.env.ANTIGRAVITY_CLI_COMMAND, GROK_BUILD_COMMAND: process.env.GROK_BUILD_COMMAND,
      DEEPSEEK_HARNESS_COMMAND: fake.root + "/missing/dsh",
      NODE_OPTIONS: "--import " + vendorSources.href, FAKE_VENDOR_SOURCES_FILE: vendorAnswers,
      AUTOBYTEUS_EXTENSIONS_CATALOG_URL: "http://127.0.0.1:1/catalog.json",
    } });
    const credential = server.ownerCredential;
    const url = new URL(server.serverUrl);
    return runtimeAccountsClient(fake, url, createGraphqlClient(url, (input, init) =>
      fetch(input, { ...init, headers: { ...init?.headers as Record<string, string>, authorization: "Bearer " + credential } })), kinds);
  };

  return {
    start: async () => {
      states.set("interactive", "yes");
      states.set("grok-latest", NEWEST_VENDOR_VERSION); // Grok's own program answers it
      fs.writeFileSync(vendorAnswers, JSON.stringify({
        codex: { status: 200, body: "rust-v" + NEWEST_VENDOR_VERSION }, claude: { status: 200, body: NEWEST_VENDOR_VERSION },
        grok: { status: 200, body: NEWEST_VENDOR_VERSION }, antigravity: { status: 200, body: JSON.stringify({ version: NEWEST_VENDOR_VERSION }) },
      }));
      fs.mkdirSync(runtimeRoot, { recursive: true });
      fs.writeFileSync(path.join(runtimeRoot, ".env"), "ENABLE_UPDATE_CHECKS=false\n");
      return launch();
    },
    restart: async () => {
      await server!.stop();
      server = undefined;
      return launch();
    },
    /** What the process that runs now has written to its log. */
    output: () => server!.output(),
    dispose: async () => {
      try { await server?.stop(); }
      finally { await removeOwnedTestRuntime(runtimeRoot); }
    },
  };
};
