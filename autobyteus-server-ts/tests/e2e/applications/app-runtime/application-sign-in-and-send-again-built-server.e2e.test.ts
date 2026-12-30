/**
 * An application's agent and team member meet a signed-out Codex, the person signs in under Settings → Agent Runtimes,
 * and the application sends again (autobyteus-68, AC-003). Nothing is checked before the start: the conversation the
 * application reads and the run's own record say that Codex isn't signed in, at the agent and at the member. After the
 * sign-in the next input gets an answer in the same Codex thread of the same run; nothing is reopened or started again.
 *
 * Boundary: `dist/app.js` as a child process on a test-owned runtime root, the configuration fixture's package (one agent
 * and a team) with its backend starting and sending, the server's own sign-in (`startAgentRuntimeSignIn`, which runs
 * `codex login`), and the scripted Codex (`tests/fixtures/agent-runtimes-fake-cli.mjs`: signed out, a turn meets a 401).
 * No model, no account, no network. `BROWSER` is set as on a Docker node, so that the server offers Sign in.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-runtime/application-sign-in-and-send-again-built-server.e2e.test.ts --no-watch
 */
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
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

type Json = Record<string, any>;

const FAKE_CLI = path.resolve(import.meta.dirname, "../../../fixtures/agent-runtimes-fake-cli.mjs");
const CODEX = "codex_app_server";
const SENTENCE = "Codex App Server isn't signed in on the node this agent runs on. "
  + "Sign in to Codex App Server in Settings → Agent Runtimes for that node.";
const ANSWER = "Signed in now: here is the answer.";

/** The fixture's backend plus a query that sends to one of its runs' agents, the member of a team included. */
const BACKEND = `import base from "./base.mjs";
export default {
  ...base, queries: {
    ...base.queries,
    say: async ({ bindingId, memberAddress, text }, context) => {
      await context.agentExecution.sendInput({ address: { bindingId, memberAddress }, input: { text } });
      return { sent: true };
    },
  },
};
`;

type Subject = { name: "the agent" | "the team member"; query: string; memberAddress: string | null; bindingId: string;
  agentRunId: string; rootRunId: string | null };

describe("an application's agent after a sign-in (built Studio server, scripted Codex)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `app-sign-in-${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`);
  const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "asi-")));
  const fakeBin = path.join(folder, "bin");
  const fakeState = path.join(folder, "state");
  let server: Awaited<ReturnType<typeof startBuiltTestServer>> | undefined;
  let pagePath = "";
  const subjects: Subject[] = [];

  const setState = (name: string, value: string) => fs.writeFileSync(path.join(fakeState, name), value);
  const turns = (): Array<{ threadId: string; text: string }> => {
    const file = path.join(fakeState, "turns.jsonl");
    return fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
  };
  /** The threads a Codex app-server process was asked to take up again: only a new process does that. */
  const resumed = (): string[] => {
    const file = path.join(fakeState, "resumes.jsonl");
    return fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line).threadId) : [];
  };
  const rest = async (method: "GET" | "POST", route: string, body?: unknown) => {
    const response = await fetch(`${server!.serverUrl}/rest${route}`, {
      method,
      headers: body === undefined ? {} : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) as Json : null };
  };
  const graphql = async (query: string, variables: Json = {}): Promise<Json> => {
    const response = await fetch(`${server!.serverUrl}/graphql`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }),
    });
    const body = await response.json() as { data?: Json; errors?: Array<{ message: string }> };
    if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((entry) => entry.message).join(" | ")}`);
    return body.data!;
  };
  const backend = async (name: string, input: Json): Promise<Json> => {
    const reply = await rest("POST", `${pagePath}/backend/queries/${name}`, { input });
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    return reply.body!.result as Json;
  };
  /** What the application's page reads for this agent's conversation. */
  const conversation = async (subject: Subject): Promise<string> => {
    const member = subject.memberAddress ? `&member=${encodeURIComponent(subject.memberAddress)}` : "";
    const reply = await rest("GET", `${pagePath}/agent-conversations/${encodeURIComponent(subject.bindingId)}?version=2${member}`);
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    return JSON.stringify(reply.body);
  };
  /** What AutoByteus's own views read for this run: the record behind the agents area. */
  const runRecord = async (subject: Subject): Promise<string> => JSON.stringify((await graphql(
    "query($a: String!, $root: AgentRunHistoryRoot) { agentRunHistoryPage(agentRunId: $a, root: $root) { frames } }",
    { a: subject.agentRunId, root: subject.rootRunId ? { kind: "agent_team", runId: subject.rootRunId } : null },
  )).agentRunHistoryPage.frames);
  const codexAccount = async (): Promise<string> => (await graphql(
    "{ agentRuntimes { runtimeKind accounts { id state } } }")).agentRuntimes
    .find((row: Json) => row.runtimeKind === CODEX).accounts[0].state as string;

  beforeAll(async () => {
    fs.mkdirSync(fakeBin, { recursive: true });
    fs.mkdirSync(fakeState, { recursive: true });
    fs.mkdirSync(path.join(folder, "home"));
    fs.symlinkSync(FAKE_CLI, path.join(fakeBin, "codex"));
    setState("codex-account", "signedOut");
    setState("codex-track-accounts", "yes");
    setState("codex-turn", "expire");
    server = await startBuiltTestServer({
      runtimeRoot,
      port: await reserveLoopbackPort(),
      timeoutMs: 240_000,
      environment: createSanitizedTestEnvironment({
        HOME: path.join(folder, "home"),
        OLLAMA_HOSTS: "http://127.0.0.1:9",
        LMSTUDIO_HOSTS: "http://127.0.0.1:9",
        CODEX_APP_SERVER_COMMAND: path.join(fakeBin, "codex"),
        FAKE_RUNTIME_STATE_DIR: fakeState,
        BROWSER: "/usr/bin/true",
      }),
    });
    const built = buildConfigurationProbePackage({ destination: path.join(folder, "package"), agent: true,
      runtimeKind: CODEX, model: "gpt-5.6-luna" });
    const dist = path.join(built.applicationRoot, "backend", "dist");
    fs.renameSync(path.join(dist, "entry.mjs"), path.join(dist, "base.mjs"));
    fs.writeFileSync(path.join(dist, "entry.mjs"), BACKEND);
    await graphql("mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }",
      { input: { sourceKind: "LOCAL_PATH", source: built.packageRoot } });
    const application = (await graphql("{ listApplications { id localApplicationId } }")).listApplications
      .find((entry: Json) => entry.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID) as Json;
    const endpoint = `/applications/${encodeURIComponent(application.id as string)}`;
    const ensured = await rest("POST", `${endpoint}/backend/ensure-ready`);
    expect(ensured.status, JSON.stringify(ensured.body)).toBe(200);
    pagePath = (await rest("GET", `${endpoint}/page`)).body!.pagePath as string;
  }, 300_000);

  afterAll(async () => {
    if (server?.child.exitCode === null) await server.stop().catch(() => server!.child.kill("SIGKILL"));
    await removeOwnedTestRuntime(runtimeRoot);
    fs.rmSync(folder, { recursive: true, force: true });
  }, 60_000);

  it("signed out, the agent's and the team member's first message say so, in the conversation and in the run's record", async () => {
    const agent = await backend("launchProbeAgentRun", { launchRequestId: `asi-${randomBytes(4).toString("hex")}`, text: "first to the agent" });
    subjects.push({ name: "the agent", query: "launchProbeAgentRun", memberAddress: null, bindingId: agent.bindingId,
      agentRunId: agent.agentRunId, rootRunId: null });
    const team = await backend("launchProbeRun", { launchRequestId: `asi-${randomBytes(4).toString("hex")}`, text: "first to the member" });
    const tree = (await graphql("query($id: String!) { getTeamRunResumeConfig(teamRunId: $id) { executionTree } }", { id: team.teamRunId }))
      .getTeamRunResumeConfig.executionTree;
    const memberRunId = /"agent_run_id":"([^"]+)"/.exec(JSON.stringify(tree))![1]!;
    subjects.push({ name: "the team member", query: "launchProbeRun", memberAddress: "/probe", bindingId: team.bindingId,
      agentRunId: memberRunId, rootRunId: team.teamRunId });

    for (const subject of subjects) {
      await expect.poll(() => conversation(subject), { timeout: 60_000, message: `${subject.name}'s conversation` }).toContain(SENTENCE);
      await expect.poll(() => runRecord(subject), { timeout: 60_000, message: `${subject.name}'s run record` }).toContain("RUNTIME_NOT_SIGNED_IN");
      expect(await runRecord(subject), `${subject.name}'s run record`).toContain(SENTENCE);
    }
  }, 240_000);

  it("after Sign in, the next message to each gets an answer in the same conversation, with nothing reopened (AC-003)", async () => {
    expect(subjects, "both met the signed-out Codex").toHaveLength(2);
    const firstThreads = subjects.map((subject) =>
      turns().find((turn) => turn.text.includes(subject.memberAddress ? "first to the member" : "first to the agent"))!.threadId);
    expect(resumed(), "nothing was resumed before the sign-in").toEqual([]);
    setState("codex-turn", "complete");
    setState("codex-reply", ANSWER);

    // Settings → Agent Runtimes → Sign in: the server runs `codex login`; the person finishes it in the browser.
    expect((await graphql(`mutation { startAgentRuntimeSignIn(runtimeKind: "${CODEX}", accountId: "default") { code } }`))
      .startAgentRuntimeSignIn.code).toBeNull();
    setState("codex-login", "complete");
    await expect.poll(codexAccount, { timeout: 60_000 }).toBe("SIGNED_IN");

    for (const [index, subject] of subjects.entries()) {
      const text = `second to ${subject.name}`;
      await backend("say", { bindingId: subject.bindingId, memberAddress: subject.memberAddress, text });
      await expect.poll(() => conversation(subject), { timeout: 60_000, message: `${subject.name}'s answer` }).toContain(ANSWER);
      const second = turns().find((turn) => turn.text.includes(text));
      expect(second?.threadId, `${subject.name} goes on in the same Codex thread`).toBe(firstThreads[index]);
      expect(resumed(), `${subject.name}'s thread was taken up by a process started after the sign-in`).toContain(firstThreads[index]);
      const shown = await conversation(subject);
      expect(shown, "the earlier failure stays in the same conversation").toContain(SENTENCE);
      expect(await runRecord(subject), "the same run holds the answer").toContain(ANSWER);
    }
  }, 240_000);
});
