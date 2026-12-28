/**
 * A failed turn on the Codex runtime as an application sees it, through the BUILT Studio server (autobyteus-789,
 * framework contract 7 "Turn ends", SR-009; API-05 on Codex).
 *
 * Codex ends a failed turn with one turn-terminal failure and no turn completion of its own; the application must get
 * exactly one end for it: ERROR (from TURN_FAILED), and no TURN_COMPLETED. The native runtime's path is CONV-03 in
 * `application-agent-conversation.e2e.test.ts`.
 *
 *   CONV-C01 the first turn fails at the provider: the binding is FAILED (RUN_FAILED), the read shows the user's message,
 *            then the turn's TURN_FAILURE, and does not say ended (autobyteus-98); a later turn sent to the FAILED binding reaches the
 *            application as TURN_STARTED then one ERROR with the provider's message, nothing after it; the read at that
 *            ERROR already holds its TURN_FAILURE; an idle shutdown ends the binding (Lead Radar's path after RUN_FAILED)
 *
 * The failure is real: Codex App Server calls the provider with a login that is a SYNTHETIC, invalid API key in a
 * throwaway CODEX_HOME (never the user's login, no credits spent), and the provider answers 401. Needs the `codex` CLI
 * and network access to the provider, so it is gated:
 *   env -i PATH="$PATH" HOME=<temp> TMPDIR="$TMPDIR" RUN_CODEX_E2E=1 pnpm -C autobyteus-server-ts exec vitest run \
 *     tests/e2e/applications/app-pages/application-agent-conversation-codex-failure.e2e.test.ts
 * after `pnpm -C autobyteus-server-ts build`. Model: CODEX_E2E_MODEL (default gpt-6.1-terra, TESTING.md).
 */
import { randomBytes } from "node:crypto";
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
import { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID } from "../../../fixtures/application-configuration/build-package.mjs";

type Json = Record<string, any>;
const ENABLED = process.env.RUN_CODEX_E2E === "1" && fs.existsSync(builtServerEntry) && process.platform !== "win32";
const MODEL = process.env.CODEX_E2E_MODEL?.trim() || "gpt-6.1-terra";
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const waitUntil = async <T>(label: string, read: () => Promise<T> | T, accept: (value: T) => boolean, timeoutMs = 120_000, everyMs = 200): Promise<T> => {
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
        onEvent: async (event) => { events.push(event.event); },
        onError: async (error) => { events.push({ type: "SUBSCRIPTION_ERROR", message: String(error?.message ?? error) }); },
        onClosed: async (close) => { events.push({ type: "SUBSCRIPTION_CLOSED", reason: close.reason }); },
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
describeIf("A failed turn on Codex, as an application sees it (autobyteus-789)", () => {
  let server: Awaited<ReturnType<typeof startBuiltTestServer>>;
  let runtimeRoot = "";
  let applicationId = "";
  const folders: string[] = [];
  const folder = (label: string) => {
    const created = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `conv789c-${label}-`)));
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
    const codexHome = folder("codex-home");
    // A synthetic API key: the provider refuses it (401). Not a credential of anyone's.
    fs.writeFileSync(path.join(codexHome, "auth.json"), JSON.stringify({ auth_mode: "apikey", OPENAI_API_KEY: `sk-conv789-synthetic-${randomBytes(6).toString("hex")}`, tokens: null, last_refresh: null }));
    runtimeRoot = path.join(testRuntimeRoot, `conv789c-${Date.now()}`);
    server = await startBuiltTestServer({
      runtimeRoot,
      port: await reserveLoopbackPort(),
      timeoutMs: 240_000,
      environment: { HOME: home, CODEX_HOME: codexHome, OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: "http://127.0.0.1:9" },
    });
    const built = buildConfigurationProbePackage({ destination: path.join(folder("pkg"), "package"), applicationId: CONFIGURATION_PROBE_APPLICATION_ID, agent: true, runtimeKind: "codex_app_server", model: MODEL });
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

  it("CONV-C01: a failed Codex turn reaches the application as one ERROR and nothing after it; the read shows its TURN_FAILURE at once; the binding is FAILED, not read as ended, and an idle shutdown ends it", async () => {
    const { bindingId } = await q("launchProbeAgentRun", { launchRequestId: `conv789c-${randomBytes(4).toString("hex")}`, text: "FIRST hello" }) as { bindingId: string };
    await waitUntil("the first turn to fail", async () => (await q("getProbe", { bindingId })).status, (status) => status === "FAILED");
    const first = await conversation(bindingId);
    expect((first.entries as Json[]).map((entry) => entry.kind)).toEqual(["USER_MESSAGE", "TURN_FAILURE"]);
    expect(first).toMatchObject({ working: false, ended: false });
    expect(journal(bindingId).map((row) => row.family)).toEqual(["RUN_STARTED", "RUN_FAILED"]);

    // A later turn on the FAILED binding, watched from before it starts.
    await q("watchProbe", { bindingId });
    await q("sendProbeInput", { bindingId, text: "SECOND please" });
    await waitUntil("the ERROR of the second turn", async () => (await events()).filter((event) => event.type === "ERROR").length, (count) => count > 0, 180_000, 5);
    const atError = await conversation(bindingId);
    await sleep(5_000);
    const seen = await events();
    console.log("CONV-C01 events:", JSON.stringify(seen.map((event) => event.type)), "ERROR:", JSON.stringify(seen.find((event) => event.type === "ERROR")).slice(0, 400));
    expect(seen.map((event) => event.type), "the turn's one end is ERROR; nothing after it").toEqual(["TURN_STARTED", "ERROR"]);
    expect(String(seen[1]!.message)).toMatch(/401/);
    expect((atError.entries as Json[]).filter((entry) => entry.kind === "TURN_FAILURE"), "the read at the ERROR holds its TURN_FAILURE").toHaveLength(2);
    const after = await conversation(bindingId);
    expect((after.entries as Json[]).map((entry) => entry.kind)).toEqual(["USER_MESSAGE", "TURN_FAILURE", "USER_MESSAGE", "TURN_FAILURE"]);
    expect((after.entries as Json[])[3]!.message).toBe(seen[1]!.message);
    expect(after).toMatchObject({ working: false, ended: false });
    expect((await q("getProbe", { bindingId })).status).toBe("FAILED");
    expect(journal(bindingId).at(-1)?.family).toBe("RUN_FAILED");

    expect(await q("idleProbe", { bindingId })).toEqual({ shutDown: true, status: "TERMINATED" });
    // The node writes the journal as the binding ends; a read in that moment can meet a locked database.
    const ended = await waitUntil("RUN_TERMINATED in the journal", () => { try { return journal(bindingId); } catch { return []; } }, (rows) => rows.at(-1)?.family === "RUN_TERMINATED", 30_000);
    expect(ended.at(-1)).toEqual({ family: "RUN_TERMINATED", reason: "idle_shutdown" });
  }, 420_000);
});
