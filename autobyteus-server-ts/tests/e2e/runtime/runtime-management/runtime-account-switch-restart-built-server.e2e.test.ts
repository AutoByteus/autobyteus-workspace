/**
 * autobyteus-498 (AC-005, AC-014; TESTING.md rule 10): the server is restarted between a Switch and the next message, there
 * and back, for each runtime: what was chosen and which account began the conversation are read from disk. The BUILT server
 * (`dist/app.js`) on its own data folder, stand-in vendor programs and synthetic sign-ins. It sends nothing outside the
 * machine: a check reads the vendors' newest versions from the Settings probe's stand-in, loaded into the server; Prisma's
 * own version check is off; the list of extensions is at a closed local port.
 * Prerequisite: pnpm -C autobyteus-server-ts build. From autobyteus-server-ts under TESTING.md's clean environment:
 * pnpm exec vitest run tests/e2e/runtime/runtime-management/runtime-account-switch-restart-built-server.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { removeOwnedTestRuntime, startBuiltTestServer, testRuntimeRoot } from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { createGraphqlClient, fakeRuntimeState, prepareFakeRuntimes } from "../../helpers/agent-runtimes-e2e-harness.js";
import { until } from "../../helpers/agy-runtime-error-fixture.js";
import { runtimeAccountsClient } from "../../helpers/runtime-accounts-e2e-node.js";

const fake = prepareFakeRuntimes({ label: "account-switch-restart", grokInstalled: true });
const states = fakeRuntimeState(fake.stateDir);
const runtimeRoot = path.join(testRuntimeRoot, `account-switch-restart-${process.pid}-${Date.now()}`);
// Antigravity keeps several accounts on macOS only (ASM-003).
const runtimes = [
  { cli: "codex", kind: "codex_app_server", model: "gpt-5.6-luna", turns: "turns.jsonl" },
  { cli: "claude", kind: "claude_agent_sdk", model: "claude-fake-sonnet", turns: "claude-turns.jsonl" },
  { cli: "grok", kind: "grok_build", model: "grok-4.7", turns: "turns.jsonl" },
  ...process.platform === "darwin" ? [{ cli: "agy", kind: "antigravity_cli", model: "gemini-3.8-flash-low", turns: "turns.jsonl" }] : [],
];
const userInstallNode = pathToFileURL(path.resolve(import.meta.dirname, "../../../setup/user-install-node.mjs"));
const vendorSources = pathToFileURL(path.resolve(import.meta.dirname, "../../../../../autobyteus-web/tests/e2e/fixtures/agent-runtimes-vendor-sources.mjs"));
const vendorAnswers = path.join(fake.root, "vendor-sources.json");
const newestVersion = "99.0.0";
type Turn = { account: string; threadId: string; text: unknown };
let server: Awaited<ReturnType<typeof startBuiltTestServer>> | undefined;
let node: ReturnType<typeof runtimeAccountsClient>;

const start = async () => {
  server = await startBuiltTestServer({ runtimeRoot, environment: {
    HOME: fake.root, PATH: fake.binDir + ":" + process.env.PATH, DISPLAY: ":42", CODEX_HOME: fake.root + "/codex",
    CLAUDE_CONFIG_DIR: process.env.CLAUDE_CONFIG_DIR, FAKE_RUNTIME_STATE_DIR: fake.stateDir,
    CODEX_APP_SERVER_COMMAND: process.env.CODEX_APP_SERVER_COMMAND, CLAUDE_CODE_EXECUTABLE_PATH: process.env.CLAUDE_CODE_EXECUTABLE_PATH,
    ANTIGRAVITY_CLI_COMMAND: process.env.ANTIGRAVITY_CLI_COMMAND, GROK_BUILD_COMMAND: process.env.GROK_BUILD_COMMAND,
    DEEPSEEK_HARNESS_COMMAND: fake.root + "/missing/dsh",
    NODE_OPTIONS: "--import " + userInstallNode.href + " --import " + vendorSources.href, FAKE_VENDOR_SOURCES_FILE: vendorAnswers,
    CHECKPOINT_DISABLE: "1", AUTOBYTEUS_EXTENSIONS_CATALOG_URL: "http://127.0.0.1:1/catalog.json",
  } });
  const credential = server.ownerCredential;
  const url = new URL(server.serverUrl);
  node = runtimeAccountsClient(fake, url, createGraphqlClient(url, (input, init) =>
    fetch(input, { ...init, headers: { ...init?.headers as Record<string, string>, authorization: "Bearer " + credential } })), runtimes.map(({ kind }) => kind));
};
const restart = async () => { await server!.stop(); server = undefined; await start(); };

beforeAll(async () => {
  for (const { cli } of runtimes) {
    states.set(cli + "-account", "signedIn");
    states.set(cli + "-turn", "complete");
  }
  states.set("codex-track-accounts", "yes");
  states.set("interactive", "yes");
  states.set("grok-latest", newestVersion); // Grok's own program answers it
  fs.writeFileSync(vendorAnswers, JSON.stringify({
    codex: { status: 200, body: "rust-v" + newestVersion }, claude: { status: 200, body: newestVersion },
    grok: { status: 200, body: newestVersion }, antigravity: { status: 200, body: JSON.stringify({ version: newestVersion }) },
  }));
  fs.mkdirSync(runtimeRoot, { recursive: true });
  fs.writeFileSync(path.join(runtimeRoot, ".env"), "ENABLE_UPDATE_CHECKS=false\n");
  await start();
}, 180_000);
afterAll(async () => {
  try { await server?.stop(); }
  finally {
    vi.unstubAllEnvs();
    await fake.dispose();
    await removeOwnedTestRuntime(runtimeRoot);
  }
}, 60_000);

it("each runtime's agent goes on after a restart: handed over once when the account changed, there and back; the same conversation when not", async () => {
  const records = (file: string) => (states.read(file) ?? "").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Turn);
  const agents: Array<(typeof runtimes)[number] & { added: string; runId: string; threads: string[] }> = [];
  for (const runtime of runtimes) {
    const { runId, socket } = await node.singleAgent(runtime.kind, runtime.model);
    socket.terminate();
    agents.push({ ...runtime, added: "", runId, threads: [] });
  }

  /** One message to each agent, in a window opened for it: it arrives once, on the expected account, handed over or not. */
  const everyAgentHears = async (what: string, account: "own" | "added", handover: boolean) => {
    for (const agent of agents) {
      const words = agent.cli + " " + what;
      const window = await node.agentWindow(agent.runId);
      try {
        window.send(words);
        const heard = () => records(agent.turns).filter((turn) => JSON.stringify(turn.text).includes(words));
        await until(() => heard().length > 0, words + " arrives", 30_000);
        await until(() => window.frames.some((f) => f.type === "TURN_COMPLETED") && window.status() === "idle", words + " answered", 15_000);
        expect(heard(), words + " arrives once").toHaveLength(1);
        expect(heard()[0]!.account, words).toBe(account === "own" ? "default" : agent.added);
        expect(JSON.stringify(heard()[0]!.text).includes("runtime hand-over"), words + " handed over").toBe(handover);
        agent.threads.push(heard()[0]!.threadId);
      } finally { window.socket.terminate(); }
    }
  };
  const everyRuntimeUses = async (account: "own" | "added") => {
    await node.recheck(); // as opening the page does
    for (const { kind, added } of agents) {
      expect((await node.row(kind)).updates.latestVersion, kind + " read from the stand-in").toBe(newestVersion);
      expect(await node.actionsFor(kind)("use", account === "own" ? "default" : added)).toMatchObject({ code: null, workingAgentsStopped: 0, agentsNotStopped: 0 });
    }
  };

  await everyAgentHears("first job", "own", false);
  for (const agent of agents) agent.added = await node.login(agent.kind);
  await everyRuntimeUses("added");
  await restart();
  for (const { kind, added } of agents) expect((await node.row(kind)).accounts.filter((one) => one.active).map((one) => one.id)).toEqual([added]);
  await everyAgentHears("second job", "added", true);
  await restart(); // nothing changed: the conversation is opened again
  await everyAgentHears("third job", "added", false);
  await everyRuntimeUses("own");
  await restart();
  await everyAgentHears("fourth job", "own", true);
  await everyAgentHears("fifth job", "own", false);

  for (const { cli, runId, threads } of agents) {
    const [first, second, third, fourth, fifth] = threads;
    expect([third, fifth], cli).toEqual([second, fourth]);
    expect(new Set([first, second, fourth]).size, cli + " never returns to an earlier conversation").toBe(3);
    const chat = await node.chatOf(runId);
    for (const what of ["first", "second", "third", "fourth", "fifth"]) expect(chat).toContain(`${cli} ${what} job`);
    expect(chat.split("account changed, so a new session continues")).toHaveLength(3);
  }
}, 300_000);
