/**
 * A replaced application whose new version moved skills to other folders, through the BUILT Studio server (autobyteus-87,
 * UC-014, AC-002). Agents that are alive hold the workspace's skill folders; a new run that wants a skill of the same name
 * from another folder is refused ("Workspace skill path collision"). Version 2 of the invented application swaps the skills
 * of two of its agents and renames a third:
 * - replaced while it runs: after Enter both conversations go on with the new folders; the renamed agent's conversation
 *   cannot be continued and a new one starts;
 * - replaced while its program is off (after a restart of the node, not entered): both conversations stay open and go on,
 *   whichever is taken up first; the renamed agent's ends.
 *
 * Boundary: `dist/app.js` as a child process on a test-owned runtime root, real application workers and the Codex runtime,
 * which links skills into the workspace, over the test-owned fake app server (`codex-usage-limit-app-server.mjs`). No
 * Codex program, account or key.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-pages/application-update-skill-folders.e2e.test.ts --no-watch
 */
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { create } from "tar";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createSanitizedTestEnvironment,
  removeOwnedTestRuntime,
  reserveLoopbackPort,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import {
  buildConfigurationProbePackage,
  CONFIGURATION_PROBE_APPLICATION_ID,
} from "../../../fixtures/application-configuration/build-package.mjs";

type RunningServer = Awaited<ReturnType<typeof startBuiltTestServer>>;
type Json = Record<string, any>;

const CODEX_FAKE = fileURLToPath(new URL("../../../fixtures/codex-usage-limit-app-server.mjs", import.meta.url));
const CODEX_MODEL = "gpt-e2e";
/** Each version's three single-agent slots: the agent each names and the one skill in that agent's own folder. */
const AGENTS: Record<1 | 2, ReadonlyArray<Readonly<{ slot: string; agent: string; skill: string }>>> = {
  1: [{ slot: "probeAgent", agent: "probe-solo", skill: "alpha-notes" },
    { slot: "secondAgent", agent: "probe-second", skill: "beta-notes" },
    { slot: "thirdAgent", agent: "probe-third", skill: "gamma-notes" }],
  2: [{ slot: "probeAgent", agent: "probe-solo", skill: "beta-notes" },
    { slot: "secondAgent", agent: "probe-second", skill: "alpha-notes" },
    { slot: "thirdAgent", agent: "probe-fourth", skill: "gamma-notes" }],
};
const BACKEND_ENTRY = `import base from "./fixture-entry.mjs";
export default { ...base, queries: { ...base.queries,
  launchSlot: async (input, context) => {
    const agent = await context.agentResources.requireRunnable(input.slot);
    const leaf = agent.leaves[0];
    const binding = await context.agentExecution.startAgent({ launchRequestId: input.launchRequestId, executionResourceRef: agent.executionResourceRef,
      launch: { kind: "AGENT", workspaceRootPath: leaf.workspaceRootPath, llmModelIdentifier: leaf.llmModelIdentifier, autoExecuteTools: true, runtimeKind: leaf.runtimeKind },
      initialInput: { text: input.text } });
    return { bindingId: binding.bindingId };
  },
  reopen: async (input, context) => { try { return { status: (await context.agentExecution.reopen(input.bindingId)).status }; } catch (error) { return { error: error.message }; } },
  send: async (input, context) => { await context.agentExecution.sendInput({ address: { bindingId: input.bindingId, memberAddress: null }, input: { text: input.text } }); return { sent: true }; },
} };`;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const waitUntil = async <T>(label: string, read: () => Promise<T> | T, accept: (value: T) => boolean, timeoutMs = 90_000): Promise<T> => {
  const deadline = Date.now() + timeoutMs;
  let last: T | undefined;
  while (Date.now() < deadline) {
    last = await read();
    if (accept(last)) return last;
    await sleep(100);
  }
  throw new Error(`Timed out waiting for ${label}; last value: ${JSON.stringify(last)?.slice(0, 1500)}`);
};

describe("a replaced application that moved skills between its agents' folders (autobyteus-87, UC-014)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `app-update-skills-${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`);
  const owned = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "aus-")));
  const turnLog = path.join(owned, "codex-turns.jsonl");
  const linkFolder = path.join(runtimeRoot, "applications", CONFIGURATION_PROBE_APPLICATION_ID, "workspace", ".codex", "skills");
  const versions: Record<number, string> = {};
  let server: RunningServer;
  let port = 0;
  let applicationId = "";
  let marks = 0;

  const graphql = async (query: string, variables: Json = {}): Promise<Json> => {
    const response = await fetch(`${server.serverUrl}/graphql`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }),
    });
    const body = await response.json() as { data?: Json; errors?: Array<{ message: string }> };
    if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((entry) => entry.message).join(" | ")}`);
    return body.data!;
  };
  const rest = async (method: string, route: string, body?: unknown): Promise<{ status: number; body: any }> => {
    const response = await fetch(`${server.serverUrl}/rest${route}`, {
      method, headers: body === undefined ? {} : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };
  const appRoute = () => `/applications/${encodeURIComponent(applicationId)}`;
  const enter = async (): Promise<void> => {
    const entered = await rest("POST", `${appRoute()}/backend/ensure-ready`);
    expect(entered.body.state, JSON.stringify(entered.body)).toBe("ready");
  };
  const pageQuery = async (name: string, input: unknown): Promise<any> => {
    const { pagePath } = (await rest("GET", `${appRoute()}/page`)).body as { pagePath: string };
    const answer = await rest("POST", `${pagePath}/backend/queries/${name}`, { input });
    expect(answer.status, `${name}: ${JSON.stringify(answer.body)}`).toBe(200);
    return answer.body.result ?? answer.body;
  };
  /** The status of one stored conversation, read without starting the application. */
  const status = (bindingId: string): string | undefined => {
    const database = new DatabaseSync(path.join(runtimeRoot, "applications", CONFIGURATION_PROBE_APPLICATION_ID, "db", "platform.sqlite"), { readOnly: true });
    try {
      return (database.prepare("SELECT status FROM __autobyteus_run_bindings WHERE binding_id = ?").get(bindingId) as { status: string } | undefined)?.status;
    } finally { database.close(); }
  };
  /** Which agent's folder each skill linked in the application's workspace comes from. */
  const linked = (): Record<string, string> => Object.fromEntries((fs.existsSync(linkFolder) ? fs.readdirSync(linkFolder) : []).sort()
    .filter((name) => fs.existsSync(path.join(linkFolder, name)))
    .map((name) => [name, path.basename(path.dirname(path.dirname(fs.realpathSync(path.join(linkFolder, name)))))]));
  /** Resolves when the runtime has taken a turn whose input carries `mark`. */
  const turnTaken = (mark: string) => waitUntil(`a turn: ${mark}`,
    () => fs.existsSync(turnLog) && fs.readFileSync(turnLog, "utf8").includes(mark), Boolean);
  const start = async (slot: string): Promise<string> => {
    const mark = `MARK-${++marks}.`;
    const { bindingId } = await pageQuery("launchSlot", { slot, launchRequestId: `${slot}-${marks}`, text: `Hello ${mark}` }) as { bindingId: string };
    await turnTaken(mark);
    return bindingId;
  };
  const say = async (bindingId: string): Promise<void> => {
    const mark = `MARK-${++marks}.`;
    await pageQuery("send", { bindingId, text: `Hello ${mark}` });
    await turnTaken(mark);
  };

  const buildVersion = async (v: 1 | 2): Promise<string> => {
    const built = buildConfigurationProbePackage(
      { destination: path.join(owned, `v${v}`), agent: true, job: true, runtimeKind: "codex_app_server", model: CODEX_MODEL });
    const agentsRoot = path.join(built.applicationRoot, "agents");
    const template = fs.readFileSync(path.join(agentsRoot, "probe-solo", "agent.md"), "utf8");
    const config = JSON.parse(fs.readFileSync(path.join(agentsRoot, "probe-solo", "agent-config.json"), "utf8")) as Json;
    for (const { agent, skill } of AGENTS[v]) {
      const folder = path.join(agentsRoot, agent);
      fs.mkdirSync(path.join(folder, "skills", skill), { recursive: true });
      fs.writeFileSync(path.join(folder, "agent.md"), template.replace("name: Probe Solo", `name: ${agent}`));
      fs.writeFileSync(path.join(folder, "agent-config.json"), JSON.stringify({ ...config, skillNames: [skill] }, null, 2));
      fs.writeFileSync(path.join(folder, "skills", skill, "SKILL.md"), `---\nname: ${skill}\ndescription: Invented notes.\n---\n${skill} of version ${v}.\n`);
    }
    const manifest = JSON.parse(fs.readFileSync(built.manifestPath, "utf8")) as Json;
    manifest.executionResourceSlots = [
      ...(manifest.executionResourceSlots as Json[]).filter((slot) => !AGENTS[v].some((entry) => entry.slot === slot.slotKey)),
      ...AGENTS[v].map(({ slot, agent }) => ({ slotKey: slot, defaultExecutionResourceRef: { source: "bundle", kind: "AGENT", localId: agent } })),
    ];
    fs.writeFileSync(built.manifestPath, JSON.stringify(manifest, null, 2));
    const dist = path.join(built.applicationRoot, "backend", "dist");
    fs.renameSync(path.join(dist, "entry.mjs"), path.join(dist, "fixture-entry.mjs"));
    fs.writeFileSync(path.join(dist, "entry.mjs"), BACKEND_ENTRY);
    const file = path.join(owned, `probe-${v}.tar.gz`);
    await create({ file, gzip: true, cwd: built.packageRoot, portable: true }, ["applications"]);
    return file;
  };
  const install = (source: string, replace: boolean) => graphql(
    "mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }",
    { input: { sourceKind: "LOCAL_PATH", source, acceptUncheckedFile: true, replace } });
  const startServer = async (): Promise<void> => {
    server = await startBuiltTestServer({
      runtimeRoot, port, timeoutMs: 240_000,
      environment: createSanitizedTestEnvironment({
        HOME: path.join(owned, "home"), OLLAMA_HOSTS: "http://127.0.0.1:9",
        CODEX_APP_SERVER_COMMAND: CODEX_FAKE, CODEX_FAKE_MODEL: CODEX_MODEL, CODEX_FAKE_LOG: turnLog,
      }),
    });
  };

  const VERSION_1_LINKS = { "alpha-notes": "probe-solo", "beta-notes": "probe-second" };
  const VERSION_2_LINKS = { "alpha-notes": "probe-second", "beta-notes": "probe-solo" };

  beforeAll(async () => {
    fs.mkdirSync(path.join(owned, "home"));
    versions[1] = await buildVersion(1);
    versions[2] = await buildVersion(2);
    port = await reserveLoopbackPort();
    await startServer();
    await install(versions[1]!, false);
    applicationId = ((await graphql("{ listApplications { id localApplicationId } }")).listApplications as Json[])
      .find((entry) => entry.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID)!.id as string;
  }, 420_000);

  afterAll(async () => {
    if (server && server.child.exitCode === null) await server.stop().catch(() => server.child.kill("SIGKILL"));
    await removeOwnedTestRuntime(runtimeRoot);
    fs.rmSync(owned, { recursive: true, force: true });
  }, 60_000);

  it("replaced while it runs: both conversations go on with the moved skills, and the renamed agent starts a new one", async () => {
    await enter();
    const [first, second, third] = [await start("probeAgent"), await start("secondAgent"), await start("thirdAgent")];
    expect(linked()).toEqual({ ...VERSION_1_LINKS, "gamma-notes": "probe-third" });

    await install(versions[2]!, true);
    await enter();
    for (const bindingId of [first, second]) {
      expect(await pageQuery("reopen", { bindingId })).toEqual({ status: "ATTACHED" });
      await say(bindingId);
    }
    expect(await pageQuery("reopen", { bindingId: third }))
      .toEqual({ error: expect.stringMatching(/^Agent definition '.+' was not found\.$/) });
    await start("thirdAgent");
    expect(linked()).toEqual({ ...VERSION_2_LINKS, "gamma-notes": "probe-fourth" });
  }, 240_000);

  it("replaced while its program is off: both open conversations stay open and go on with the moved skills", async () => {
    await install(versions[1]!, true);
    await enter();
    const [first, second, third] = [await start("probeAgent"), await start("secondAgent"), await start("thirdAgent")];
    await server.stop();
    await startServer();
    // A start of AutoByteus runs each open single agent's conversation again, while the application's program stays off.
    // The status route answers once that recovery is over, and does not start the program.
    expect((await rest("GET", `${appRoute()}/backend/status`)).body.state).not.toBe("ready");
    expect(linked()).toEqual({ ...VERSION_1_LINKS, "gamma-notes": "probe-third" });

    await install(versions[2]!, true);
    // On a failure, the server's own reasons are the message.
    expect([status(first), status(second), status(third)],
      server.output().split("\n").filter((line) => line.includes("could not be")).join("\n"))
      .toEqual(["ATTACHED", "ATTACHED", "TERMINATED"]);
    expect(linked()).toEqual(VERSION_2_LINKS);

    await enter();
    await say(first);
    await say(second);
    await start("thirdAgent");
    expect(linked()).toEqual({ ...VERSION_2_LINKS, "gamma-notes": "probe-fourth" });
  }, 420_000);
});
