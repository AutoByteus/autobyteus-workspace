import { prepareLiveHome } from "../../helpers/live-test-home.js";
/**
 * A Claude turn that leaves a background command running, as an application sees it, through the BUILT Studio server
 * (autobyteus-789 Known Risk 1, U-003; the native runtime's case is CONV-08 in `application-agent-conversation.e2e.test.ts`).
 *
 * An application ends its agent's work with `shutDownIfIdle` at each turn end (Lead Radar's rule). While a background
 * command still runs, the run is not quiet, so the check must answer `false`; the application then waits for the next
 * turn end. On Claude that next turn end exists: Claude starts a turn of its own when the background command ends.
 *
 *   CONV-C02 the user's turn starts `sleep …` with run_in_background and ends; `shutDownIfIdle` at that turn end
 *            answers false (ATTACHED); after the command ends, a turn Claude starts itself reaches the application
 *            (TURN_STARTED, TURN_COMPLETED) with no input from anyone; `shutDownIfIdle` at its end answers true
 *            (TERMINATED, RUN_TERMINATED idle_shutdown)
 *
 * Paid inference (a few short haiku turns) with the test vault's Anthropic key: the server gets a throwaway HOME and
 * CLAUDE_CONFIG_DIR and AUTOBYTEUS_CLAUDE_AUTH=api-key (TESTING.md "Claude Code"), so nothing of the user's
 * ~/.claude is read or written. Gated:
 * Prepare ISO_HOME and the sharing address first (TESTING.md#test-vault, Private HOME).
 *   env -i PATH="$PATH" HOME="$ISO_HOME" TMPDIR="$TMPDIR" RUN_CLAUDE_E2E=1 AUTOBYTEUS_TEST_VAULT="$AUTOBYTEUS_TEST_VAULT" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-pages/application-agent-conversation-claude-background-task.e2e.test.ts
 * after `pnpm -C autobyteus-server-ts build`, with the `claude` CLI on PATH. Model: CLAUDE_E2E_MODEL (default: the
 * node's first model whose identifier holds "haiku").
 */
import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  builtServerEntry,
  removeOwnedTestRuntime,
  reserveLoopbackPort,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { capturedTestVaultSetting } from "../../../../../test-support/test-vault/test-vault-selection.js";
import { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID } from "../../../fixtures/application-configuration/build-package.mjs";

type Json = Record<string, any>;
const which = (command: string) => { try { return execFileSync("which", [command], { encoding: "utf8" }).trim(); } catch { return ""; } };
const TEST_VAULT = capturedTestVaultSetting()?.trim() || "";
const ENABLED = process.env.RUN_CLAUDE_E2E === "1" && fs.existsSync(builtServerEntry) && TEST_VAULT !== "" && which("claude") !== "" && process.platform !== "win32";
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const waitUntil = async <T>(label: string, read: () => Promise<T> | T, accept: (value: T) => boolean, timeoutMs = 120_000, everyMs = 250): Promise<T> => {
  const deadline = Date.now() + timeoutMs;
  let last: T | undefined;
  while (Date.now() < deadline) {
    last = await read();
    if (accept(last)) return last;
    await sleep(everyMs);
  }
  throw new Error(`Timed out waiting for ${label}; last: ${JSON.stringify(last)?.slice(0, 1500)}`);
};

/** The probe's backend with a watch of the event stream, the binding's status and an idle shutdown. */
const WRAPPER = `import base from "./probe-entry-789.mjs";
const events = [];
export default {
  ...base,
  queries: {
    ...base.queries,
    watchProbe: async (input, context) => {
      await context.agentExecution.subscribeEventStream({ bindingId: input.bindingId, memberAddress: null }, {
        onEvent: async (event) => { events.push({ ...event.event, at: Date.now() }); },
        onError: async (error) => { events.push({ type: "SUBSCRIPTION_ERROR", message: String(error?.message ?? error), at: Date.now() }); },
        onClosed: async (close) => { events.push({ type: "SUBSCRIPTION_CLOSED", reason: close.reason, at: Date.now() }); },
      });
      return { watching: true };
    },
    probeEvents: async () => ({ events }),
    idleProbe: async (input, context) => {
      const result = await context.agentExecution.shutDownIfIdle(input.bindingId);
      return { shutDown: result.shutDown, status: result.binding?.status ?? null };
    },
    getProbe: async (input, context) => {
      const binding = await context.agentExecution.get(input.bindingId);
      return { status: binding?.status ?? null };
    },
  },
};
`;

const describeIf = ENABLED ? describe : describe.skip;
describeIf("A Claude background command outlives its turn, as an application sees it (autobyteus-789 Known Risk 1)", () => {
  let server: Awaited<ReturnType<typeof startBuiltTestServer>>;
  let runtimeRoot = "";
  let applicationId = "";
  let model = "";
  const folders: string[] = [];
  const folder = (label: string) => {
    const created = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `conv789k-${label}-`)));
    folders.push(created);
    return created;
  };
  const gql = async (query: string, variables: Json = {}) => {
    const reply = await fetch(`${server.serverUrl}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await reply.json() as Json;
    if (body.errors?.length) throw new Error(JSON.stringify(body.errors));
    return body.data as Json;
  };
  const rest = async (method: string, route: string, body?: unknown) => {
    const reply = await fetch(`${server.serverUrl}/rest${route}`, { method, headers: body === undefined ? {} : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await reply.text();
    return { status: reply.status, body: text ? JSON.parse(text) : null };
  };
  const pagePath = async (): Promise<string> => (await rest("GET", `/applications/${encodeURIComponent(applicationId)}/page`)).body.pagePath as string;
  const q = async (name: string, input: unknown) => {
    const answer = await rest("POST", `${await pagePath()}/backend/queries/${name}`, { input });
    expect(answer.status, JSON.stringify(answer.body)).toBe(200);
    return answer.body.result as Json;
  };
  const conversation = async (bindingId: string) => (await rest("GET", `${await pagePath()}/agent-conversations/${encodeURIComponent(bindingId)}`)).body as Json;
  const events = async (): Promise<Json[]> => (await q("probeEvents", {})).events as Json[];
  const ends = (seen: Json[]) => seen.filter((event) => event.type === "TURN_COMPLETED" || event.type === "TURN_INTERRUPTED" || event.type === "ERROR");
  const journal = (bindingId: string): Array<{ family: string; reason: string | null }> => {
    const databases: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name === "platform.sqlite") databases.push(full);
      }
    };
    walk(runtimeRoot);
    for (const database of databases) {
      const db = new DatabaseSync(database, { readOnly: true });
      try {
        if (db.prepare("select name from sqlite_master where type = 'table' and name = '__autobyteus_execution_event_journal'").all().length === 0) continue;
        const rows = (db.prepare("select family, payload_json, binding_json from __autobyteus_execution_event_journal order by journal_sequence").all() as Json[])
          .filter((row) => String(row.binding_json).includes(bindingId));
        if (rows.length) return rows.map((row) => ({ family: String(row.family), reason: (JSON.parse(String(row.payload_json)) as Json).reason ?? null }));
      } finally {
        db.close();
      }
    }
    return [];
  };

  beforeAll(async () => {
    const home = folder("home");
    runtimeRoot = path.join(testRuntimeRoot, `conv789k-${Date.now()}`);
    prepareLiveHome(home);
    server = await startBuiltTestServer({
      runtimeRoot,
      port: await reserveLoopbackPort(),
      timeoutMs: 240_000,
      testVaultSetting: TEST_VAULT,
      environment: {
        HOME: home,
        CLAUDE_CONFIG_DIR: path.join(home, "claude-config"),
        AUTOBYTEUS_CLAUDE_AUTH: "api-key",
        OLLAMA_HOSTS: "http://127.0.0.1:9",
        LMSTUDIO_HOSTS: "http://127.0.0.1:9",
      },
    });
    model = process.env.CLAUDE_E2E_MODEL?.trim() || "";
    if (!model) {
      const snapshots = (await gql("query($runtimeKind: String) { providerModelCatalogSnapshots(runtimeKind: $runtimeKind) { llmModels { modelIdentifier } } }",
        { runtimeKind: "claude_agent_sdk" })).providerModelCatalogSnapshots as Json[];
      const available = snapshots.flatMap((snapshot) => (snapshot.llmModels as Json[]).map((entry) => entry.modelIdentifier as string));
      model = available.find((id) => id.includes("haiku")) ?? "";
      expect(model, `claude_agent_sdk models: ${available.join(", ")}`).not.toBe("");
    }
    const built = buildConfigurationProbePackage({ destination: path.join(folder("pkg"), "package"), applicationId: CONFIGURATION_PROBE_APPLICATION_ID, agent: true, runtimeKind: "claude_agent_sdk", model });
    const dist = path.join(built.applicationRoot, "backend", "dist");
    fs.renameSync(path.join(dist, "entry.mjs"), path.join(dist, "probe-entry-789.mjs"));
    fs.writeFileSync(path.join(dist, "entry.mjs"), WRAPPER);
    await gql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }`, { input: { sourceKind: "LOCAL_PATH", source: built.packageRoot } });
    applicationId = ((await gql("{ listApplications { id localApplicationId } }")).listApplications as Json[])
      .find((application) => application.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID)!.id as string;
    expect((await rest("POST", `/applications/${encodeURIComponent(applicationId)}/backend/ensure-ready`)).status).toBe(200);
  }, 420_000);

  afterAll(async () => {
    if (server?.child.exitCode === null) await server.stop().catch(() => server.child.kill("SIGKILL"));
    if (runtimeRoot) await removeOwnedTestRuntime(runtimeRoot);
    for (const created of folders) fs.rmSync(created, { recursive: true, force: true });
  }, 120_000);

  it("CONV-C02: shutDownIfIdle answers false while the background command runs; Claude's own turn after its end reaches the application, and the check at that turn's end shuts the run down", async () => {
    const marker = `conv789k-${randomBytes(4).toString("hex")}`;
    // The launch turn only greets, so the watch can start before the turn that matters.
    const { bindingId } = await q("launchProbeAgentRun", { launchRequestId: `conv789k-${randomBytes(4).toString("hex")}`, text: "Reply with the single word READY." }) as { bindingId: string };
    await waitUntil("the launch turn to end", () => conversation(bindingId), (read) => read.working === false && (read.entries as Json[]).some((entry) => entry.kind === "AGENT_TEXT"), 180_000, 500);
    await q("watchProbe", { bindingId });

    await q("sendProbeInput", { bindingId, text: [
      "Use the Bash tool with run_in_background set to true to run this exact command:",
      `sleep 20; echo ${marker}`,
      "Do not wait for it. Reply only STARTED and end your turn.",
      "When you are later notified that it finished, reply with the word it printed.",
    ].join("\n") });
    const firstEnd = await waitUntil("the user's turn to end", events, (seen) => ends(seen).length >= 1, 180_000);
    const turnEnd = ends(firstEnd)[0]!;
    expect(turnEnd.type, JSON.stringify(turnEnd).slice(0, 400)).toBe("TURN_COMPLETED");
    const tool = firstEnd.find((event) => event.type === "TOOL_STARTED");
    console.log("CONV-C02 user turn:", JSON.stringify(firstEnd.map((event) => event.type)), "tool:", JSON.stringify(tool ?? null).slice(0, 400));
    expect(tool?.arguments?.run_in_background, "the user's turn started the command in the background").toBe(true);

    // The command still runs: the run is not quiet.
    const atTurnEnd = await q("idleProbe", { bindingId });
    console.log("CONV-C02 shutDownIfIdle at the user's turn end:", JSON.stringify(atTurnEnd), "seconds after the end:", ((Date.now() - turnEnd.at) / 1000).toFixed(1));
    expect(atTurnEnd).toEqual({ shutDown: false, status: "ATTACHED" });

    // No one sends anything; Claude's own turn after the command's end is the next turn end the application sees.
    const later = await waitUntil("a turn Claude starts itself after the command ends", events,
      (seen) => ends(seen).length >= 2, 180_000, 500);
    const selfTurn = later.slice(later.indexOf(ends(later)[0]!) + 1);
    console.log("CONV-C02 after the user's turn:", JSON.stringify(selfTurn.map((event) => event.type)), "seconds after the user's turn end:", ((ends(later)[1]!.at - turnEnd.at) / 1000).toFixed(1));
    expect(selfTurn.map((event) => event.type)).toContain("TURN_STARTED");
    expect(ends(later)[1]!.type).toBe("TURN_COMPLETED");
    const read = await conversation(bindingId);
    const lastText = (read.entries as Json[]).filter((entry) => entry.kind === "AGENT_TEXT").at(-1);
    console.log("CONV-C02 Claude's own reply:", JSON.stringify(lastText?.text ?? null).slice(0, 300));
    console.log("CONV-C02 the read after Claude's own turn:", JSON.stringify((read.entries as Json[]).map((entry) => entry.kind)), JSON.stringify({ working: read.working, ended: read.ended }));

    expect(await q("idleProbe", { bindingId })).toEqual({ shutDown: true, status: "TERMINATED" });
    const ended = await waitUntil("RUN_TERMINATED in the journal", () => { try { return journal(bindingId); } catch { return []; } }, (rows) => rows.at(-1)?.family === "RUN_TERMINATED", 30_000);
    expect(ended.at(-1)).toEqual({ family: "RUN_TERMINATED", reason: "idle_shutdown" });
  }, 600_000);
});
