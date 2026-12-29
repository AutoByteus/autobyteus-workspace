/**
 * An application whose bundled default runtime cannot run on this node stays available, so its setup can be read and saved
 * (autobyteus-55, AC-001, AC-003 up to the launch after the switch, AC-007; only definition errors quarantine). Starting,
 * reading, saving and resetting ask no runtime; a launch goes ahead and its first turn says what is wrong (autobyteus-68).
 *
 * Real studio server over HTTP, started with Codex signed out and the Brief Studio sample application (its importable
 * package, built by `pnpm -C autobyteus-server-ts test:integration:prepare`) in the package roots, so the application is
 * present at startup. Before the fix: startup quarantined it (503 `QUARANTINED`) and its setup could not be read or saved.
 * The runtime CLIs are the scripted `tests/fixtures/agent-runtimes-fake-cli.mjs`, and the native model of SU-04 is a loopback
 * LM Studio stand-in: no real model, no account, no network.
 *
 * Command (resolved temp HOME, TESTING.md):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/app-config/application-setup-without-default-runtime-startup.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import fs from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { startStudioE2eRuntimeServer } from "../../helpers/studio-runtime-test-server.js";
import { assertBriefStudioPackageBuilt, BRIEF_STUDIO_PACKAGE } from "../../helpers/brief-studio-package.js";
import { createGraphqlClient, fakeRuntimeState, installVendorSourceStub } from "../../helpers/agent-runtimes-e2e-harness.js";
import { until } from "../../helpers/agy-runtime-error-fixture.js";
import { createSetupChecks, runtimeAsks, type SetupRest } from "../../helpers/application-setup-without-default-runtime-checks.js";

const fake = await vi.hoisted(async () => {
  const { prepareFakeRuntimes } = await import("../../helpers/agent-runtimes-e2e-harness.js");
  return prepareFakeRuntimes({ label: "application-setup-startup-e2e", grokInstalled: true });
});

const MODEL = "gpt-5.6-luna";
const NATIVE_KEY = "setup-fixture-model";

/** A stand-in for LM Studio, the native runtime's local model host: its model list, and a one-line streamed answer. */
const startLmStudioStandIn = async () => {
  const chatRequests: Array<{ model: string }> = [];
  const server = createServer(async (req, res) => {
    if (req.method === "GET") {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ models: [{ key: NATIVE_KEY, max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] }));
      return;
    }
    let raw = "";
    for await (const chunk of req) raw += chunk;
    chatRequests.push(JSON.parse(raw) as { model: string });
    const base = { id: `chat-${chatRequests.length}`, object: "chat.completion.chunk", created: 1, model: NATIVE_KEY };
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.write(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: { role: "assistant", content: "OK" }, finish_reason: null }] })}\n\n`);
    res.write(`data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: {}, finish_reason: "stop" }] })}\n\n`);
    res.end("data: [DONE]\n\n");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return {
    origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    chatRequests,
    close: () => { server.closeAllConnections(); return new Promise<void>((resolve) => server.close(() => resolve())); },
  };
};

describe("Application with a signed-out Codex default at startup (real studio server, Brief Studio, scripted CLIs)", () => {
  const states = fakeRuntimeState(fake.stateDir);
  let fastify: FastifyInstance;
  let url: URL;
  let sources: ReturnType<typeof installVendorSourceStub>;
  let client: ReturnType<typeof createGraphqlClient>;
  let applicationId = "";
  let lmStudio: Awaited<ReturnType<typeof startLmStudioStandIn>>;

  const rest: SetupRest = async (method, route, body) => {
    const response = await sources.realFetch(new URL(`/rest${route}`, url), {
      method, headers: body === undefined ? {} : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };
  const threadStarts = () => (states.read("app-server-requests.log") ?? "").split("\n").filter((method) => method === "thread/start").length;

  beforeAll(async () => {
    assertBriefStudioPackageBuilt();
    // Codex is signed out BEFORE the server starts.
    states.set("codex-account", "signedOut");
    states.set("codex-models", MODEL);
    states.set("claude-account", "signedIn");
    fs.writeFileSync(path.join(fake.dataDir, ".env"),
      `AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\nAUTOBYTEUS_APPLICATION_PACKAGE_ROOTS=${BRIEF_STUDIO_PACKAGE}\n`);
    appConfigProvider.config.setCustomAppDataDir(fake.dataDir);
    lmStudio = await startLmStudioStandIn();
    vi.stubEnv("LMSTUDIO_HOSTS", lmStudio.origin);
    sources = installVendorSourceStub();
    const started = await startStudioE2eRuntimeServer();
    fastify = started.fastify;
    url = started.mainUrl;
    client = createGraphqlClient(url, sources.realFetch);
    const apps = await client.post(`{ listApplications { id localApplicationId } }`);
    applicationId = apps.data.listApplications.find((app: any) => app.localApplicationId === "brief-studio").id as string;
  }, 120_000);

  afterAll(async () => {
    await fastify?.close();
    sources?.restore();
    await lmStudio?.close();
    vi.unstubAllEnvs();
    await fake.dispose();
  }, 120_000);

  const asked = () => runtimeAsks(states.read("cli-calls.log"));
  const checks = () => createSetupChecks({
    rest,
    applicationId,
    setAccount: (runtime, state) => states.set(`${runtime}-account`, state),
    asked,
  });
  const gql = async (query: string, variables: Record<string, unknown>) => {
    const result = await client.post(query, variables);
    expect(result.errors, JSON.stringify(result.errors)).toBeUndefined();
    return result.data;
  };

  it("SU-01 started with Codex signed out, Brief Studio is available: its setup reads runnable and no runtime was asked (AC-001)", async () => {
    await checks().expectRunnableDefaultView("at startup");
    expect(asked().filter((call) => call.startsWith("codex app-server")), "no Codex app server was started").toEqual([]);
  }, 120_000);

  it("SU-02 another runtime saves and a reset returns to the default, with no restart and no runtime asked (AC-003, AC-007)", async () => {
    await checks().expectSetupServedWithoutDefaultRuntime();
  }, 120_000);

  it("SU-03 a launch goes ahead, and the first turn says at the team member that Codex isn't signed in (autobyteus-68 AC-003)", async () => {
    // The scripted turn meets a 401, as a signed-out Codex's does; the server then reads the account and ends the turn.
    states.set("codex-track-accounts", "yes");
    states.set("codex-turn", "expire");
    try {
      const launched = await checks().launchDraft("Brief drafted while signed out");
      expect(launched.result.errors, JSON.stringify(launched)).toBeUndefined();
      expect(launched.result.data.launchDraftRun.status).toBe("ATTACHED");
      const teamRunId = launched.result.data.launchDraftRun.runId as string;
      const tree = (await gql("query($id: String!) { getTeamRunResumeConfig(teamRunId: $id) { executionTree } }", { id: teamRunId }))
        .getTeamRunResumeConfig.executionTree;
      const memberRunIds = [...new Set([...JSON.stringify(tree).matchAll(/"agent_run_id":"([^"]+)"/g)].map((match) => match[1]!))];
      const record = async () => JSON.stringify(await Promise.all(memberRunIds.map(async (agentRunId) => (await gql(
        "query($a: String!, $root: AgentRunHistoryRoot) { agentRunHistoryPage(agentRunId: $a, root: $root) { frames } }",
        { a: agentRunId, root: { kind: "agent_team", runId: teamRunId } })).agentRunHistoryPage.frames)));
      let shown = "";
      await until(async () => (shown = await record()).includes("RUNTIME_NOT_SIGNED_IN"), "the sign-in failure in the run's record", 60_000);
      expect(shown).toContain("Codex App Server isn't signed in on the node this agent runs on.");
    } finally {
      states.set("codex-track-accounts", "no");
      states.set("codex-turn", "inProgress");
    }
  }, 120_000);

  it("SU-04 after the switch to a native model, a launch from the application starts its run on that model (AC-003)", async () => {
    const catalog = await client.post(
      `mutation($p: String!, $r: String) { ensureProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier } } }`,
      { p: "LMSTUDIO", r: "autobyteus" });
    const nativeModel = catalog.data.ensureProviderModelCatalog.llmModels
      .map((model: { modelIdentifier: string }) => model.modelIdentifier)
      .find((id: string) => id.startsWith(NATIVE_KEY)) as string;
    expect(nativeModel, JSON.stringify(catalog)).toBeTruthy();
    const saved = await checks().putChoice(await checks().expectRunnableDefaultView("before the switch"), "autobyteus", nativeModel);
    expect(saved.body.readiness, JSON.stringify(saved.body.readiness)).toEqual({ status: "RUNNABLE", issues: [] });
    const codexThreads = threadStarts();
    expect(lmStudio.chatRequests).toHaveLength(0);

    const launched = await checks().launchDraft("Brief drafted on a native model");

    expect(launched.result.errors, JSON.stringify(launched)).toBeUndefined();
    expect(launched.result.data.launchDraftRun.status).toBe("ATTACHED");
    await until(() => lmStudio.chatRequests.length > 0, "the drafting team's first request reached the chosen model");
    expect(lmStudio.chatRequests[0]!.model).toBe(NATIVE_KEY);
    expect(threadStarts(), "no Codex thread started").toBe(codexThreads);
  }, 120_000);
});
