import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { KeyringSummary } from "autobyteus-ts/secrets/shared-vault-messages.js";
import type { TokenUsageRunSummaryGraphql } from "../../../src/api/graphql/types/token-usage-stats.js";
import type { RuntimeModelUsageGraphql } from "../../../src/api/graphql/types/usage-figures.js";
import { startCollaborationHarness, callTool, segment, type CollaborationHarness, type Frame, type Rec } from "../helpers/collaboration-root-harness.js";
import { addKey, vaultRequest } from "../helpers/key-vault.js";
import { openFixtureKeyrings } from "../helpers/test-keyrings.js";
import { tokenUsageQueries } from "../helpers/token-usage-graphql.js";
import { until } from "../helpers/agy-runtime-error-fixture.js";

// autobyteus-687: usage as an open Token tab gets it, through the real Studio server: real Agent, Team and Org roots, the real
// `/ws/run-status` socket, GraphQL and the node's own Key Vault. The models are not real: the Antigravity CLI is scripted
// (`AGY_FAKE_REPLY_USAGE`), and `globalThis.fetch` answers Anthropic for the AutoByteus runtime, with made-up keys.
// - RUN-USAGE-E2E-001 (AC-004, AC-005, AC-014): a Team that delegated nothing is told of its usage (`RUN_USAGE_CHANGED`); then a
//   member delegates to an agent on another runtime: the Team is told of the delegated run's call, and that call counts for
//   that member and once in the Team's total. A notice carries no figures; a read after it has the call.
// - RUN-USAGE-E2E-002 (AC-005): the same notice and sum for an Org in which nobody delegated.
// - RUN-USAGE-E2E-003 (AC-001, AC-002, AC-006, AC-027, AC-029): one run on a company key, then on a private key, then on another
//   runtime: a row for each, their moneys apart. The first organization is renamed and removed: name, then `removed`, figures unchanged.
// Run: env -i PATH HOME TMPDIR RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=$PWD/tests/fixtures/agy-failure-cli.mjs
//   pnpm exec vitest run tests/e2e/token-usage/run-usage-notice-and-keys.e2e.test.ts --no-watch
const cli = process.env.ANTIGRAVITY_CLI_COMMAND ?? "";
const enabled = process.env.RUN_AGY_FAILURE_E2E === "1" && spawnSync(cli, ["--version"], { stdio: "ignore" }).status === 0;
const suite = enabled ? describe : describe.skip;

const RING = "provider.anthropic.api-key";
const NATIVE = "autobyteus";
const MODEL = "claude-sonnet-5-5";
const AGY = "antigravity_cli";
const AGY_MODEL = "gemini-3.8-flash-low";
const AGY_USAGE = { input_tokens: 100, output_tokens: 7, thinking_tokens: 0, cache_read_tokens: 0, total_tokens: 107 };
const COMPANY_KEY = "made-up-company-key-value";
const PRIVATE_KEY = "made-up-private-key-value";

/** A streamed Messages reply of 1,000 input and 100 output tokens. */
const anthropicReply = (model: string): string => [
  ["message_start", { type: "message_start", message: { id: `msg_${randomUUID()}`, type: "message", role: "assistant", model,
    content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1_000, output_tokens: 0 } } }],
  ["content_block_start", { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }],
  ["content_block_delta", { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "OK" } }],
  ["content_block_stop", { type: "content_block_stop", index: 0 }],
  ["message_delta", { type: "message_delta", delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 100 } }],
  ["message_stop", { type: "message_stop" }],
].map(([event, data]) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`).join("");

const rowsOf = (summary: TokenUsageRunSummaryGraphql) => summary.runtimeModels.map((row) => ({
  runtime: row.runtimeKind, model: row.modelDisplayName, billing: row.billing, organization: row.organization?.label ?? row.organization?.state ?? null }));
const nativeRow = (organization: string | null) => ({ runtime: NATIVE, model: MODEL, billing: "per_token", organization });
const agyRow = expect.objectContaining({ runtime: AGY, billing: "unknown", organization: null });
const sum = (values: Array<number | null | undefined>) => values.reduce<number>((total, value) => total + (value ?? 0), 0);

suite("Usage of a run, told and read while it works, and the organization that paid (autobyteus-687; real HTTP/WS/vault, scripted models)", () => {
  const originalFetch = globalThis.fetch;
  const usedKeys: string[] = [];
  const priorUsage = process.env["AGY_FAKE_REPLY_USAGE"];
  const ids: Rec = {};
  const names: Rec = {};
  let h: CollaborationHarness;
  let usage: ReturnType<typeof tokenUsageQueries>;
  let companyId = "";

  const native = () => ({ ...h.config(), runtimeKind: NATIVE, llmModelIdentifier: MODEL });
  /** A `/ws/run-status` connection that follows one run, as an open page does. */
  const follow = async (kind: "agent" | "agent_team" | "agent_org", runId: string) => {
    const socket = new WebSocket(`ws://${h.url.host}/ws/run-status`);
    const frames: Frame[] = [];
    socket.on("message", (raw: unknown) => frames.push(JSON.parse(String(raw))));
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    socket.send(JSON.stringify({ type: "SUBSCRIBE", payload: { runs: [{ kind, runId }] } }));
    await until(() => frames.some((frame) => frame.type === "RUN_STATUS_SNAPSHOT"), `run-status snapshot of ${runId}`);
    const notices = () => frames.filter((frame) => frame.type === "RUN_USAGE_CHANGED");
    return { notices, close: () => socket.close() };
  };

  beforeAll(async () => {
    globalThis.fetch = (async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      const request = new Request(input, init);
      const url = new URL(request.url);
      if (url.hostname !== "api.anthropic.com") return originalFetch(input, init);
      if (url.pathname === "/v1/messages/count_tokens") return Response.json({ input_tokens: 1_000 });
      usedKeys.push(request.headers.get("x-api-key") ?? "");
      const { model } = await request.json() as { model: string };
      return new Response(anthropicReply(model), { status: 200, headers: { "content-type": "text/event-stream" } });
    }) as typeof fetch;
    process.env["AGY_FAKE_REPLY_USAGE"] = JSON.stringify(AGY_USAGE);
    h = await startCollaborationHarness("run-usage-e2e", { beforeServer: openFixtureKeyrings });
    usage = tokenUsageQueries((source, variables) => h.graphql(source, variables));
    companyId = (await addKey(h.url.origin, RING, COMPANY_KEY, "Company")).organizations.find((key) => key.label === "Company")!.id;
    await h.graphql("mutation($p: String!, $r: String) { ensureProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier } } }",
      { p: "ANTHROPIC", r: NATIVE });
    const suffix = randomUUID().slice(0, 6);
    names.helper = `Usage helper ${suffix}`;
    ids.manager = await h.agentDefinition(`Usage manager ${suffix}`);
    ids.mate = await h.agentDefinition(`Usage mate ${suffix}`);
    ids.helper = await h.agentDefinition(names.helper);
    ids.team = await h.teamDefinition(`Usage team ${suffix}`, [["manager", ids.manager], ["mate", ids.mate]], "manager");
    ids.org = await h.orgDefinition(`Usage org ${suffix}`, [{ memberName: "manager", ref: ids.manager, refType: "AGENT", refScope: "SHARED" }], []);
  }, 180_000);

  afterAll(async () => {
    try { await h?.close(); } finally {
      globalThis.fetch = originalFetch;
      if (priorUsage === undefined) delete process.env["AGY_FAKE_REPLY_USAGE"]; else process.env["AGY_FAKE_REPLY_USAGE"] = priorUsage;
    }
  }, 120_000);

  it("RUN-USAGE-E2E-001: a Team is told of every member's usage, a delegated run's too, and counts it once, for its delegator", async () => {
    const root = await h.startRoot("team", ids, { memberConfigs: [
      { memberAddress: "/manager", agentDefinitionId: ids.manager, ...h.config() },
      { memberAddress: "/mate", agentDefinitionId: ids.mate, ...native() }] });
    const page = await follow("agent_team", root.rootId);
    const mate = root.members["/mate"]!;

    // Nobody has delegated anything yet.
    await root.sendTo(mate, "Say OK.");
    await until(() => page.notices().length > 0, "the Team is told of its member's usage");
    expect(page.notices()[0]!.payload).toEqual({ kind: "agent_team", runId: root.rootId });
    const before = await usage.teamUsageOf(root.rootId);
    expect(before.agents.map((agent) => agent.runId)).toEqual([mate]);
    expect(rowsOf(before.agents[0]!)).toEqual([nativeRow("Company")]);
    expect(before.total).toMatchObject({ modelCallCount: 1, grossInputTokens: 1_000, outputTokens: 100, delegatedRunCount: 0 });
    expect(before.total.billedCost).toBeGreaterThan(0);

    const delegated = await root.calls(root.managerRunId, "/manager", callTool("delegate_task", {
      recipient_address: `/${segment(names.helper)}`, description: "Say OK.", runtime_model: { runtime: NATIVE, model: MODEL } }));
    expect(delegated, JSON.stringify(delegated)).toMatchObject({ delegated: true });
    const copy = String(delegated.target_agent_run_id);
    await until(async () => (await usage.summaryOf(copy)).modelCallCount > 0, "the delegated run's call is recorded", 60_000);
    const copyUsage = await usage.summaryOf(copy);

    // One more call of the delegated run alone, while nobody else of the Team works.
    await until(async () => (await usage.summaryOf(root.managerRunId)).runtimeModels.some((row) => row.runtimeKind === AGY), "the manager's own usage is recorded");
    const told = page.notices().length;
    await root.sendTo(copy, "Say OK again.");
    await until(async () => (await usage.summaryOf(copy)).modelCallCount > copyUsage.modelCallCount, "the delegated run's second call is recorded", 60_000);
    await until(() => page.notices().length > told, "the Team is told of the delegated run's usage");
    const after = await usage.teamUsageOf(root.rootId);
    const manager = after.agents.find((agent) => agent.runId === root.managerRunId)!;
    expect(after.agents.map((agent) => agent.runId).sort()).toEqual([root.managerRunId, mate].sort());
    expect(manager.delegatedRunCount).toBe(1);
    // The delegated run may have called its model before the manager's own reply: the order of the rows is open.
    expect(rowsOf(manager)).toHaveLength(2);
    expect(rowsOf(manager)).toEqual(expect.arrayContaining([agyRow, nativeRow("Company")]));
    expect(manager.runtimeModels.find((row) => row.runtimeKind === NATIVE)!.modelCallCount).toBe(copyUsage.modelCallCount + 1);
    expect(after.agents.find((agent) => agent.runId === mate)).toEqual(before.agents[0]);

    // The total is the sum of the agents shown, each kind of money for itself.
    for (const field of ["modelCallCount", "grossInputTokens", "outputTokens", "delegatedRunCount", "unpricedTokens"] as const) {
      expect(after.total[field], field).toBe(sum(after.agents.map((agent) => agent[field])));
    }
    for (const field of ["billedCost", "otherCost"] as const) {
      expect(after.total[field] ?? 0, field).toBeCloseTo(sum(after.agents.map((agent) => agent[field])), 10);
    }
    expect(after.total.unbilledApiPriceCost).toBeNull();
    page.close();
    root.close();
    await h.terminate("team", root.rootId);
    expect(await usage.teamUsageOf(root.rootId), "a stopped Team answers the same").toEqual(after);
  }, 240_000);

  it("RUN-USAGE-E2E-002: an Org in which nobody delegated is told of its usage", async () => {
    const root = await h.startRoot("org", ids);
    const page = await follow("agent_org", root.rootId);
    await root.sendTo(root.managerRunId, "Say OK.");
    await until(() => page.notices().length > 0, "the Org is told of its usage");
    expect(page.notices()[0]!.payload).toEqual({ kind: "agent_org", runId: root.rootId });
    const { usage: org } = await h.graphql<{ usage: { total: Rec; agents: Rec[] } }>(
      `query($id: String!) { usage: getAgentOrgRunTokenUsage(orgRunId: $id) { total { modelCallCount grossInputTokens } agents { runId modelCallCount } } }`,
      { id: root.rootId });
    expect(org.agents.map((agent) => agent.runId)).toEqual([root.managerRunId]);
    expect(org.total.modelCallCount).toBeGreaterThan(0);
    expect(org.total.grossInputTokens).toBe(org.total.modelCallCount * AGY_USAGE.input_tokens);
    page.close();
    root.close();
    await h.terminate("org", root.rootId);
  }, 120_000);

  it("RUN-USAGE-E2E-003: a run on a company key, a private key and another runtime keeps them apart; the organization's name follows the vault", async () => {
    usedKeys.length = 0;
    let root = await h.startRoot("agent", ids, native());
    const runId = root.rootId;
    const calls = async () => (await usage.summaryOf(runId)).modelCallCount;
    const turn = async (text: string) => {
      const before = await calls();
      await root.sendTo(runId, text);
      await until(async () => await calls() > before, `the usage of "${text}" is recorded`, 60_000);
    };
    const stop = async () => { root.close(); await h.terminate("agent", runId); };

    await turn("First turn.");
    await stop();
    const ring = await addKey(h.url.origin, RING, PRIVATE_KEY, "Private");
    const privateId = ring.organizations.find((key) => key.label === "Private")!.id;
    await vaultRequest<KeyringSummary>(h.url.origin, `/keyrings/${RING}/in-use`, "PUT", { organizationId: privateId });
    root = await h.reopenRoot(root);
    await turn("Second turn.");
    expect(usedKeys).toEqual([COMPANY_KEY, PRIVATE_KEY]);

    await stop();
    const { saved } = await h.graphql(`mutation($input: UpdateStoppedAgentRunSelectionInput!) {
      saved: updateStoppedAgentRunSelection(input: $input) { success message } }`,
      { input: { agentRunId: runId, runtimeKind: AGY, llmModelIdentifier: AGY_MODEL, llmConfig: null } });
    expect(saved.success, saved.message).toBe(true);
    root = await h.reopenRoot(root);
    await turn("Third turn.");

    const working = await usage.summaryOf(runId);
    expect(rowsOf(working)).toEqual([nativeRow("Company"), nativeRow("Private"), agyRow]);
    const [company, own, agy] = working.runtimeModels as [RuntimeModelUsageGraphql, RuntimeModelUsageGraphql, RuntimeModelUsageGraphql];
    expect(company.organization).toEqual({ id: companyId, label: "Company", state: "named" });
    for (const row of [company, own]) {
      expect(row).toMatchObject({ modelCallCount: 1, grossInputTokens: 1_000, outputTokens: 100, priceStatus: "priced" });
      expect(row.estimatedApiTotalCost).toBeCloseTo(
        (1_000 * row.unitPrices.standardInput.pricePerMillion! + 100 * row.unitPrices.output.pricePerMillion!) / 1_000_000, 10);
    }
    expect(working.billedCost).toBeCloseTo(company.estimatedApiTotalCost! + own.estimatedApiTotalCost!, 10);
    expect(working.otherCost).toBe(agy.estimatedApiTotalCost);
    expect(working.unbilledApiPriceCost).toBeNull();
    expect(working.modelCallCount).toBe(sum(working.runtimeModels.map((row) => row.modelCallCount)));

    // Statistics of today show the same run with the same figures.
    const day = new Date();
    const range = [new Date(day.getTime() - 86_400_000), new Date(day.getTime() + 86_400_000)].map((date) => date.toISOString().slice(0, 10)) as [string, string];
    const listed = (await usage.runsInPeriod(...range)).rows.find((row) => row.runId === runId)!;
    expect(listed.figures).toMatchObject({ modelCallCount: working.modelCallCount, billedCost: working.billedCost, otherCost: working.otherCost });

    const organizationRoute = `/keyrings/${RING}/organizations/${companyId}`;
    await vaultRequest(h.url.origin, organizationRoute, "PATCH", { label: "Company 2026" });
    const renamed = await usage.summaryOf(runId);
    expect(rowsOf(renamed)[0]).toEqual(nativeRow("Company 2026"));
    await vaultRequest(h.url.origin, organizationRoute, "DELETE");
    const removed = await usage.summaryOf(runId);
    expect(removed.runtimeModels[0]!.organization).toEqual({ id: companyId, label: null, state: "removed" });
    const withoutNames = (summary: TokenUsageRunSummaryGraphql) => ({ ...summary, runtimeModels: summary.runtimeModels.map((row) => ({ ...row, organization: row.organization?.id })) });
    expect(withoutNames(removed)).toEqual(withoutNames(working));
    expect(JSON.stringify([working, renamed, removed, listed])).not.toMatch(/made-up-(company|private)-key-value/);
    await stop();
  }, 240_000);
});
