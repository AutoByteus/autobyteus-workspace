/**
 * The old-link refusals where there is no card (autobyteus-7, UC-005, AC-008): an agent that another agent delegated to,
 * and an agent that an application starts. Each gets the refusal's text, which names both locations and what to do: the
 * agent that still uses the old copy first, then the old links, and the start works once the links are deleted.
 *
 * Boundaries: delegation — a real Agent run on a test-owned Studio server (in this process), the scripted AGY CLI calling
 * the real `delegate_task`, and the delegated agent on the Codex runtime over the test-owned fake app server.
 * Application — `dist/app.js` as a child process, a real application worker and its `agentExecution.startAgent`, over the
 * same fake. No Codex or AGY program, account or key.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME); without the two AGY variables the delegation part is skipped:
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" RUN_AGY_FAILURE_E2E=1 \
 *     ANTIGRAVITY_CLI_COMMAND=$PWD/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/skills/old-skill-links-without-a-card.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  createSanitizedTestEnvironment,
  removeOwnedTestRuntime,
  reserveLoopbackPort,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import {
  buildConfigurationProbePackage,
  CONFIGURATION_PROBE_APPLICATION_ID,
} from "../../fixtures/application-configuration/build-package.mjs";
import { callTool, startCollaborationHarness, type CollaborationHarness } from "../helpers/collaboration-root-harness.js";

type Json = Record<string, any>;
type Graphql = (query: string, variables?: Json) => Promise<Json>;
type Copy = "a" | "b";

const CODEX_FAKE = fileURLToPath(new URL("../../fixtures/codex-usage-limit-app-server.mjs", import.meta.url));
const CODEX_MODEL = "gpt-e2e";
const AGENT = "a7-reviewer";
const AGENT_NAME = "A7 Reviewer";
const SKILLS = ["a7-alpha", "a7-beta"];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const waitFor = async (label: string, done: () => boolean, timeoutMs = 60_000): Promise<void> => {
  const deadline = Date.now() + timeoutMs;
  while (!done()) {
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${label}`);
    await sleep(100);
  }
};

/** Two copies of one agent package, the links of a workspace, and the package in use. */
const packageMove = (owned: string, graphql: () => Graphql) => {
  let importedId: string | null = null;
  const from = (copy: Copy) => path.join(owned, `from-${copy}`);
  const skill = (copy: Copy, name: string) => path.join(from(copy), "agents", AGENT, "skills", name);
  for (const copy of ["a", "b"] as const) {
    const folder = path.join(from(copy), "agents", AGENT);
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, "agent.md"), `---\nname: ${AGENT_NAME}\ndescription: Invented agent.\nrole: assistant\n---\n\nReview.\n`);
    fs.writeFileSync(path.join(folder, "agent-config.json"), JSON.stringify({ toolNames: [], skillNames: SKILLS }));
    for (const name of SKILLS) {
      fs.mkdirSync(skill(copy, name), { recursive: true });
      fs.writeFileSync(path.join(skill(copy, name), "SKILL.md"), `---\nname: ${name}\ndescription: Invented notes.\n---\n${name} of copy ${copy}.\n`);
    }
  }
  /** Removes the package in use, then imports the copy: the order the user follows in Settings. */
  const usePackage = async (copy: Copy): Promise<void> => {
    if (importedId) {
      await graphql()("mutation($id: String!) { removeAgentPackage(packageId: $id) { packageId } }", { id: importedId });
    }
    const list = (await graphql()("mutation($input: ImportAgentPackageInput!) { importAgentPackage(input: $input) { packageId path } }",
      { input: { sourceKind: "LOCAL_PATH", source: from(copy) } })).importAgentPackage as Json[];
    importedId = list.find((entry) => entry.path === from(copy))!.packageId as string;
  };
  const skillsFolder = (workspace: string) => path.join(workspace, ".codex", "skills");
  const links = (workspace: string): Record<string, string> => {
    const folder = skillsFolder(workspace);
    return fs.existsSync(folder)
      ? Object.fromEntries(fs.readdirSync(folder).sort().map((name) => [name, fs.readlinkSync(path.join(folder, name))]))
      : {};
  };
  const linksTo = (copy: Copy) => Object.fromEntries(SKILLS.map((name) => [name, skill(copy, name)]));
  /** Old links as a release without the removal cleanup left them. */
  const leaveOldLinks = (workspace: string) => {
    fs.mkdirSync(skillsFolder(workspace), { recursive: true });
    for (const name of SKILLS) fs.symlinkSync(skill("a", name), path.join(skillsFolder(workspace), name));
  };
  const deleteLinks = (workspace: string) => {
    for (const name of SKILLS) fs.unlinkSync(path.join(skillsFolder(workspace), name));
  };
  const locations = () => `Old location: ${from("a")}\nNew location: ${from("b")}`;
  const inUse = `is still used from its old location by ${AGENT_NAME}. Stop that agent, then send your message again.`;
  const oldLinks = [
    "This workspace still gets 2 skills from an old location, so the agent could not start.",
    "or delete the old links, and send the message again.",
  ];
  return { usePackage, links, linksTo, leaveOldLinks, deleteLinks, locations, inUse, oldLinks };
};

const delegationGate = process.env.RUN_AGY_FAILURE_E2E === "1" && !!process.env.ANTIGRAVITY_CLI_COMMAND;

describe.runIf(delegationGate)("a delegated agent that old skill links keep from starting (autobyteus-7)", () => {
  let owned = "";
  let turnLog = "";
  let h: CollaborationHarness;
  let move: ReturnType<typeof packageMove>;
  let manager = "";

  const turns = () => (fs.existsSync(turnLog) ? fs.readFileSync(turnLog, "utf8") : "");

  beforeAll(async () => {
    owned = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "old-links-delegate-")));
    turnLog = path.join(owned, "codex-turns.jsonl");
    vi.stubEnv("HOME", owned);
    vi.stubEnv("CODEX_APP_SERVER_COMMAND", CODEX_FAKE);
    vi.stubEnv("CODEX_FAKE_MODEL", CODEX_MODEL);
    vi.stubEnv("CODEX_FAKE_LOG", turnLog);
    h = await startCollaborationHarness("old-links-delegation");
    move = packageMove(owned, () => h.graphql);
    manager = await h.agentDefinition("Planner", { toolNames: ["list_available_agents"] });
  }, 180_000);

  afterAll(async () => {
    try { await h?.close(); } finally {
      vi.unstubAllEnvs();
      if (owned) fs.rmSync(owned, { recursive: true, force: true });
    }
  }, 120_000);

  it("tells the delegating agent which agent uses the old copy, then the old links, and starts once they are deleted", async () => {
    await move.usePackage("a");
    const holder = await h.startRoot("agent", { manager: AGENT }, { runtimeKind: "codex_app_server", llmModelIdentifier: CODEX_MODEL });
    await holder.sendTo(holder.rootId, "HOLDER-FIRST");
    await waitFor("the holder's turn", () => turns().includes("HOLDER-FIRST"));
    expect(move.links(h.workspace)).toEqual(move.linksTo("a"));
    await move.usePackage("b");

    const root = await h.startRoot("agent", { manager });
    const delegate = (description: string) => root.calls(root.managerRunId, "/", callTool("delegate_task", {
      recipient_address: "/a7_reviewer", description, runtime_model: { runtime: "codex_app_server", model: CODEX_MODEL },
    }));

    const usedRefusal = await delegate("REVIEW-WHILE-USED");
    console.info("DELEGATOR_GOT", JSON.stringify(usedRefusal));
    expect(usedRefusal.delegated).toBe(false);
    expect(usedRefusal.message).toContain(move.inUse);
    expect(usedRefusal.message).toContain(move.locations());
    expect(move.links(h.workspace)).toEqual(move.linksTo("a"));

    await h.terminate("agent", holder.rootId);
    move.leaveOldLinks(h.workspace);
    const linksRefusal = await delegate("REVIEW-ON-OLD-LINKS");
    console.info("DELEGATOR_GOT", JSON.stringify(linksRefusal));
    expect(linksRefusal.delegated).toBe(false);
    for (const line of move.oldLinks) expect(linksRefusal.message).toContain(line);
    expect(linksRefusal.message).toContain(move.locations());
    expect(move.links(h.workspace)).toEqual(move.linksTo("a"));
    expect(turns()).not.toContain("REVIEW-");
    expect(await root.taskAgents()).toEqual([]);

    move.deleteLinks(h.workspace);
    const delegated = await delegate("REVIEW-AFTER-DELETING");
    expect(delegated.delegated, JSON.stringify(delegated)).toBe(true);
    await waitFor("the delegated agent's turn", () => turns().includes("REVIEW-AFTER-DELETING"));
    expect(move.links(h.workspace)).toEqual(move.linksTo("b"));
  }, 300_000);
});

describe("an application's agent that old skill links keep from starting (autobyteus-7)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `old-links-app-${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`);
  const workspace = path.join(runtimeRoot, "applications", CONFIGURATION_PROBE_APPLICATION_ID, "workspace");
  let owned = "";
  let turnLog = "";
  let server: Awaited<ReturnType<typeof startBuiltTestServer>> | undefined;
  let applicationId = "";
  let move: ReturnType<typeof packageMove>;

  const turns = () => (fs.existsSync(turnLog) ? fs.readFileSync(turnLog, "utf8") : "");
  const graphql: Graphql = async (query, variables = {}) => {
    const response = await fetch(`${server!.serverUrl}/graphql`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }),
    });
    const body = await response.json() as { data?: Json; errors?: Array<{ message: string }> };
    if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((entry) => entry.message).join(" | ")}`);
    return body.data!;
  };
  const rest = async (method: string, route: string, body?: unknown): Promise<{ status: number; body: any }> => {
    const response = await fetch(`${server!.serverUrl}/rest${route}`, {
      method, headers: body === undefined ? {} : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };
  /** The application's own query, as its page calls it: it starts the node's shared agent with the text as first input. */
  const applicationStarts = async (text: string) => {
    const route = `/applications/${encodeURIComponent(applicationId)}`;
    const { pagePath } = (await rest("GET", `${route}/page`)).body as { pagePath: string };
    return rest("POST", `${pagePath}/backend/queries/launchProbeAgentRun`,
      { input: { launchRequestId: text, definitionId: AGENT, text } });
  };
  /** The text the application got. A message's line breaks are part of it. */
  const refusalText = (answer: { status: number; body: any }): string => {
    expect(answer.status, JSON.stringify(answer.body)).toBeGreaterThanOrEqual(400);
    const strings: string[] = [];
    const walk = (value: unknown) => {
      if (typeof value === "string") strings.push(value);
      else if (value && typeof value === "object") Object.values(value).forEach(walk);
    };
    walk(answer.body);
    return strings.join("\n");
  };

  beforeAll(async () => {
    owned = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "old-links-app-")));
    turnLog = path.join(owned, "codex-turns.jsonl");
    fs.mkdirSync(path.join(owned, "home"));
    const built = buildConfigurationProbePackage(
      { destination: path.join(owned, "application"), agent: true, runtimeKind: "codex_app_server", model: CODEX_MODEL });
    server = await startBuiltTestServer({
      runtimeRoot, port: await reserveLoopbackPort(), timeoutMs: 240_000,
      environment: createSanitizedTestEnvironment({
        HOME: path.join(owned, "home"), OLLAMA_HOSTS: "http://127.0.0.1:9",
        CODEX_APP_SERVER_COMMAND: CODEX_FAKE, CODEX_FAKE_MODEL: CODEX_MODEL, CODEX_FAKE_LOG: turnLog,
      }),
    });
    await graphql("mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }",
      { input: { sourceKind: "LOCAL_PATH", source: built.packageRoot } });
    applicationId = ((await graphql("{ listApplications { id localApplicationId } }")).listApplications as Json[])
      .find((entry) => entry.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID)!.id as string;
    const entered = await rest("POST", `/applications/${encodeURIComponent(applicationId)}/backend/ensure-ready`);
    expect(entered.body.state, JSON.stringify(entered.body)).toBe("ready");
    move = packageMove(owned, () => graphql);
  }, 420_000);

  afterAll(async () => {
    if (server && server.child.exitCode === null) await server.stop().catch(() => server!.child.kill("SIGKILL"));
    await removeOwnedTestRuntime(runtimeRoot);
    if (owned) fs.rmSync(owned, { recursive: true, force: true });
  }, 60_000);

  it("gives the application both locations and what to do, and starts once the old links are deleted", async () => {
    await move.usePackage("a");
    const holder = await applicationStarts("HOLDER-FIRST");
    expect(holder.status, JSON.stringify(holder.body)).toBe(200);
    await waitFor("the holder's turn", () => turns().includes("HOLDER-FIRST"));
    expect(move.links(workspace)).toEqual(move.linksTo("a"));
    await move.usePackage("b");

    const used = refusalText(await applicationStarts("START-WHILE-USED"));
    console.info("APPLICATION_GOT", JSON.stringify(used));
    expect(used).toContain(move.inUse);
    expect(used).toContain(move.locations());
    expect(move.links(workspace)).toEqual(move.linksTo("a"));

    const bindingId = (holder.body.result ?? holder.body).bindingId as string;
    const route = `/applications/${encodeURIComponent(applicationId)}`;
    const { pagePath } = (await rest("GET", `${route}/page`)).body as { pagePath: string };
    const stopped = await rest("POST", `${pagePath}/backend/queries/stopProbeBinding`, { input: { bindingId } });
    expect(stopped.status, JSON.stringify(stopped.body)).toBe(200);
    await waitFor("the holder's links to be released", () => Object.keys(move.links(workspace)).length === 0);

    move.leaveOldLinks(workspace);
    const old = refusalText(await applicationStarts("START-ON-OLD-LINKS"));
    console.info("APPLICATION_GOT", JSON.stringify(old));
    for (const line of move.oldLinks) expect(old).toContain(line);
    expect(old).toContain(move.locations());
    expect(move.links(workspace)).toEqual(move.linksTo("a"));
    expect(turns()).not.toContain("START-");

    move.deleteLinks(workspace);
    const started = await applicationStarts("START-AFTER-DELETING");
    expect(started.status, JSON.stringify(started.body)).toBe(200);
    await waitFor("the application agent's turn", () => turns().includes("START-AFTER-DELETING"));
    expect(move.links(workspace)).toEqual(move.linksTo("b"));
  }, 300_000);
});
