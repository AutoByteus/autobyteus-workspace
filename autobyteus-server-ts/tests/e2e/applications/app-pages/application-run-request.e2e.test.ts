/**
 * Agent activity's "what it was asked" for the runs an application starts (autobyteus-732, SR-010, record E `request`).
 *
 * - An app-started single-agent run and an app-started team run each show the text the app sent as their first input
 *   (a launch's `initialInput`) as `request` in `applicationAgentActivity`.
 * - With "Show application runs" on, their run-history rows carry the same text as their summary.
 * - A later input the app sends to a run does not replace its first one (the catalog keeps the first non-empty text).
 *
 * Boundary: `dist/app.js` as a child process on a test-owned runtime root, the configuration fixture package with its
 * single-agent slot (`buildConfigurationProbePackage({ agent: true })`), and the scripted AGY CLI
 * (`tests/fixtures/agy-failure-cli.mjs`), which answers any text other than `HOLD_TURN` at once. No model, no key.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-pages/application-run-request.e2e.test.ts --no-watch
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

const AGY_CLI = path.resolve(import.meta.dirname, "../../../fixtures/agy-failure-cli.mjs");
const AGENT_REQUEST = "Find three leads in Berlin";
const TEAM_REQUEST = "Draft a brief about the leads";
const LATER_INPUT = "Now add their websites";

describe("an application's runs show what they were asked (record E request, SR-010)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `app-run-request-${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`);
  const tempFolders: string[] = [];
  const tempFolder = (label: string): string => {
    const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `arr-${label}-`)));
    tempFolders.push(folder);
    return folder;
  };
  let server: Awaited<ReturnType<typeof startBuiltTestServer>>;

  const graphql = async (query: string, variables: Record<string, unknown> = {}): Promise<Json> => {
    const response = await fetch(`${server.serverUrl}/graphql`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }),
    });
    const body = await response.json() as { data?: Json; errors?: Array<{ message: string }> };
    if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((entry) => entry.message).join(" | ")}`);
    return body.data!;
  };
  const rest = async (method: string, route: string, body?: unknown): Promise<{ status: number; body: any }> => {
    const response = await fetch(`${server.serverUrl}/rest${route}`, {
      method,
      headers: body === undefined ? {} : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };
  const pageQuery = async (applicationId: string, name: string, input: unknown) => {
    const page = await rest("GET", `/applications/${encodeURIComponent(applicationId)}/page`);
    expect(page.status, JSON.stringify(page.body)).toBe(200);
    return rest("POST", `${page.body.pagePath as string}/backend/queries/${name}`, { input });
  };
  const waitUntil = async <T>(label: string, read: () => Promise<T>, accept: (value: T) => boolean): Promise<T> => {
    const deadline = Date.now() + 90_000;
    let last: T | undefined;
    while (Date.now() < deadline) {
      last = await read();
      if (accept(last)) return last;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    throw new Error(`Timed out waiting for ${label}; last value: ${JSON.stringify(last)?.slice(0, 1500)}`);
  };

  beforeAll(async () => {
    server = await startBuiltTestServer({
      runtimeRoot,
      port: await reserveLoopbackPort(),
      timeoutMs: 240_000,
      environment: createSanitizedTestEnvironment({
        HOME: tempFolder("home"),
        OLLAMA_HOSTS: "http://127.0.0.1:9",
        LMSTUDIO_HOSTS: "http://127.0.0.1:9",
        ANTIGRAVITY_CLI_COMMAND: AGY_CLI,
        RUN_AGY_FAILURE_E2E: "1",
        AGY_FAKE_CASE: "linked_skills",
      }),
    });
  }, 300_000);

  afterAll(async () => {
    if (server?.child.exitCode === null) await server.stop().catch(() => server.child.kill("SIGKILL"));
    await removeOwnedTestRuntime(runtimeRoot);
    for (const folder of tempFolders) fs.rmSync(folder, { recursive: true, force: true });
  }, 60_000);

  it("names an app-started single-agent run and team run by their first input, in Agent activity and in the run history", async () => {
    const built = buildConfigurationProbePackage({ destination: path.join(tempFolder("pkg"), "package"), agent: true });
    const imported = await graphql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId applicationCount } }`,
      { input: { sourceKind: "LOCAL_PATH", source: built.packageRoot } });
    expect((imported.importApplicationPackage as Json[]).some((entry) => entry.applicationCount > 0)).toBe(true);
    const applicationId = ((await graphql("{ listApplications { id localApplicationId } }")).listApplications as Json[])
      .find((app) => app.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID)!.id as string;
    const entered = await rest("POST", `/applications/${encodeURIComponent(applicationId)}/backend/ensure-ready`);
    expect(entered.status, JSON.stringify(entered.body)).toBe(200);

    const agent = await pageQuery(applicationId, "launchProbeAgentRun", { launchRequestId: `arr-agent-${randomBytes(4).toString("hex")}`, text: AGENT_REQUEST });
    expect(agent.status, JSON.stringify(agent.body)).toBe(200);
    const agentRunId = agent.body.result.agentRunId as string;
    const agentBindingId = agent.body.result.bindingId as string;
    const team = await pageQuery(applicationId, "launchProbeRun", { launchRequestId: `arr-team-${randomBytes(4).toString("hex")}`, text: TEAM_REQUEST });
    expect(team.status, JSON.stringify(team.body)).toBe(200);
    const teamRunId = team.body.result.teamRunId as string;
    const teamBindingId = team.body.result.bindingId as string;

    const activity = async () =>
      (await graphql(`query($id: String!) { applicationAgentActivity(applicationId: $id) { runId runKind request status } }`,
        { id: applicationId })).applicationAgentActivity as Json[];
    const rows = await waitUntil("both app runs in Agent activity, their first turns done", activity,
      (list) => list.length === 2 && list.every((row) => row.status === "DONE"));
    expect(rows.find((row) => row.runId === agentRunId)).toMatchObject({ runKind: "AGENT", request: AGENT_REQUEST });
    expect(rows.find((row) => row.runId === teamRunId)).toMatchObject({ runKind: "AGENT_TEAM", request: TEAM_REQUEST });

    for (const bindingId of [agentBindingId, teamBindingId]) {
      const sent = await pageQuery(applicationId, "sendProbeInput", { bindingId, text: LATER_INPUT });
      expect(sent.status, JSON.stringify(sent.body)).toBe(200);
    }
    const later = await waitUntil("both runs done with the later input", activity,
      (list) => list.length === 2 && list.every((row) => row.status === "DONE"));
    expect(later.find((row) => row.runId === agentRunId)?.request).toBe(AGENT_REQUEST);
    expect(later.find((row) => row.runId === teamRunId)?.request).toBe(TEAM_REQUEST);

    await graphql(`mutation { updateServerSetting(key: "AUTOBYTEUS_SHOW_APPLICATION_RUNS", value: "true") }`);
    const history = (await graphql(`{ listWorkspaceRunHistory(limitPerAgent: null) {
      agentDefinitions { runs { runId summary } }
      teamDefinitions { runs { teamRunId summary } }
    } }`)).listWorkspaceRunHistory as Json[];
    const agentRuns = history.flatMap((group) => (group.agentDefinitions as Json[]).flatMap((entry) => entry.runs as Json[]));
    const teamRuns = history.flatMap((group) => (group.teamDefinitions as Json[]).flatMap((entry) => entry.runs as Json[]));
    expect(agentRuns.find((run) => run.runId === agentRunId)?.summary).toBe(AGENT_REQUEST);
    expect(teamRuns.find((run) => run.teamRunId === teamRunId)?.summary).toBe(TEAM_REQUEST);
  }, 300_000);
});
