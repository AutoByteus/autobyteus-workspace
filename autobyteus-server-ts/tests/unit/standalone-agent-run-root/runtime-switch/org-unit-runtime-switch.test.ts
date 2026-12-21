import { keepAccount } from "../../../helpers/runtime-account-fixtures.js";
/**
 * autobyteus-83 SR-015 (CR-010): "Switch and continue" of an Org's agent unit, traced through the real chain: the unit's
 * root → the real lifecycle's in-place switch (`plan()`, the commit) → the real history catalog's `standingOf`. A unit has
 * no history row of its own (it is listed under its Org), so its standing is its Org's row. Nothing on that chain is a
 * double: the fixtures are the Org's history index, the model validator and the host agent.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { resetCollaborationRunHistoryCatalogState } from "../../../../src/run-history/services/collaboration-run-history-catalog-core.js";
import { AgentOrgRunHistoryCatalogService } from "../../../../src/run-history/services/agent-org-run-history-catalog-service.js";
import { AgentRunHistoryCatalogService } from "../../../../src/run-history/services/agent-run-history-catalog-service.js";
import { AgentRunMetadataService } from "../../../../src/run-history/services/agent-run-metadata-service.js";
import { AgentRunMetadataStore } from "../../../../src/run-history/store/agent-run-metadata-store.js";
import type { AgentOrgRunIndexRowRecord } from "../../../../src/run-history/store/agent-org-run-history-index-record-types.js";
import { StandaloneAgentRunLifecycleService } from "../../../../src/agent-execution/services/standalone-agent-run-lifecycle-service.js";
import type { AgentTeamAddress } from "../../../../src/agent-collaboration/domain/agent-team-address.js";
import type { AgentRuntimeSwitchRequest } from "../../../../src/agent-collaboration/execution/domain/agent-runtime-switch-request.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { ACCEPTING_MODEL_SELECTION_VALIDATOR } from "../../../helpers/runtime-switch-fakes.js";
import { HOST, buildManager, cleanupDirectories, metadata } from "../helpers/standalone-root-harness.js";

afterEach(async () => { vi.restoreAllMocks(); await cleanupDirectories(); });

const ORG = "org-run";
const ADDRESS = "/research_assistant" as AgentTeamAddress;
const CONTINUE = "Continue the task where it was left off.";
const CAUSE = { kind: "usage_limit" as const, resetAt: null, chosenBy: "agent_history" as const, reason: null };
const request = (): AgentRuntimeSwitchRequest => ({
  from: { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "gpt-host" },
  launch: { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus", llmConfig: null },
  cause: CAUSE,
  notice: new AgentInputUserMessage(CONTINUE, SenderType.SYSTEM, null, { sender_id: "system.usage_limit" }),
});
const orgRow = (archivedAt: string | null): AgentOrgRunIndexRowRecord => Object.freeze({
  orgRunId: ORG, orgDefinitionId: "org-def", orgDefinitionName: "Org", workspaceRootPath: "/work", summary: "",
  createdAt: "2026-11-22T00:00:00.000Z", archivedAt, terminatedAt: null,
});

/** The unit's root over the real lifecycle, history catalog, metadata store and Org catalog; `orgRows` are the Org's history. */
const unitHarness = async (input: Readonly<{ orgRows: readonly AgentOrgRunIndexRowRecord[]; contained?: boolean }>) => {
  const holder: { lifecycle?: StandaloneAgentRunLifecycleService } = {};
  const quietStop = { host: undefined as { crash(): void } | undefined };
  const h = await buildManager(undefined, undefined, {
    agentRunManager: { tryPrepareAgentRunTerminationIfQuiescent: vi.fn(async () => ({ commit: () => ({ finish: async () => {
      quietStop.host?.crash(); return { accepted: true as const }; } }) })) },
    inPlaceSwitch: {
      checkInPlaceRuntimeSwitch: (switchInput) => holder.lifecycle!.checkInPlaceRuntimeSwitch(switchInput as never),
      switchRuntimeInPlace: (switchInput) => holder.lifecycle!.switchRuntimeInPlace(switchInput as never),
    },
  });
  quietStop.host = h.host;
  resetCollaborationRunHistoryCatalogState(h.memoryDir, "agent_org");
  const orgCatalog = new AgentOrgRunHistoryCatalogService(h.memoryDir, { withInactiveHistoryMutation: vi.fn() } as never, {
    indexStore: { readIndex: async () => structuredClone(input.orgRows), writeIndex: vi.fn() } as never,
    packageCatalog: { awaitReady: async () => undefined, isAdmitted: (id: string) => input.orgRows.some((row) => row.orgRunId === id) } as never,
  });
  const catalog = new AgentRunHistoryCatalogService(h.memoryDir, {
    agentDefinitionService: { getAgentDefinitionById: async () => ({ name: "Research Assistant" }) },
    agentRunManager: { hasActiveRun: () => false }, collaborationRoots: { hasRoot: () => false, endRoot: async () => undefined },
    orgCatalog: () => orgCatalog,
  });
  const contained = input.contained ?? true;
  const unitMetadata = metadata(h.memoryDir, { address: ADDRESS, ...(contained ? { containedIn: { orgRunId: ORG, address: ADDRESS } } : {}) });
  await catalog.recordPreparedUnit({ runId: HOST, metadata: unitMetadata });
  h.setMetadata(unitMetadata);
  holder.lifecycle = new StandaloneAgentRunLifecycleService(h.memoryDir, { accountMover: keepAccount, placeOf: () => null,
    agentRunManager: { getActiveRun: (runId: string) => (h.host.run.isActive() && runId === HOST ? h.host.run : null) } as never,
    metadataService: new AgentRunMetadataService(h.memoryDir), historyCatalogService: catalog,
    workspaceManager: {} as never, tokenUsageReadiness: {} as never,
    modelSelectionValidator: ACCEPTING_MODEL_SELECTION_VALIDATOR, storedModelChecks: {} as never,
  });
  const stored = () => new AgentRunMetadataStore(h.memoryDir).readMetadata(HOST);
  return { h, catalog, stored, root: async () => (await h.manager.resolveRoot(HOST))! };
};

describe("an Org agent unit's runtime switch, through its root, the lifecycle's switch and the history catalog", () => {
  it("TFC-04h: a stopped unit of a live-listed Org switches and its continue message is posted", async () => {
    const t = await unitHarness({ orgRows: [orgRow(null)] });
    const root = await t.root();
    t.h.host.crash();
    await expect(root.switchAgentRuntime(HOST, request())).resolves.toEqual({ kind: "switched" });
    expect(await t.stored()).toMatchObject({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus",
      pendingRuntimeSwitch: { from: { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "gpt-host" } },
      containedIn: { orgRunId: ORG, address: ADDRESS } });
    expect(t.h.host.run.postUserMessage.mock.calls.at(-1)![0]).toMatchObject({ content: CONTINUE });
  });

  it("TFC-04k: a live unit is stopped quietly first, then switches the same way", async () => {
    const t = await unitHarness({ orgRows: [orgRow(null)] });
    const root = await t.root();
    await root.ensureAgentReady();
    await expect(root.switchAgentRuntime(HOST, request())).resolves.toEqual({ kind: "switched" });
    expect(await t.stored()).toMatchObject({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus", pendingRuntimeSwitch: expect.anything() });
    expect(t.h.host.run.postUserMessage.mock.calls.at(-1)![0]).toMatchObject({ content: CONTINUE });
  });

  it("an archived Org's unit is refused as any archived run is, and nothing is written or posted", async () => {
    const t = await unitHarness({ orgRows: [orgRow("2026-11-23T00:00:00.000Z")] });
    const root = await t.root();
    t.h.host.crash();
    await expect(root.switchAgentRuntime(HOST, request())).resolves.toEqual({ kind: "failed", reason: "the run was archived" });
    expect(await t.stored()).toMatchObject({ runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "gpt-host" });
    expect(await t.stored()).not.toHaveProperty("pendingRuntimeSwitch");
    expect(t.h.host.run.postUserMessage).not.toHaveBeenCalled();
  });

  it("a unit whose Org has no history row, and a run that is in no Org and has no row, are not found", async () => {
    for (const input of [{ orgRows: [] }, { orgRows: [orgRow(null)], contained: false }]) {
      const t = await unitHarness(input);
      const root = await t.root();
      t.h.host.crash();
      await expect(root.switchAgentRuntime(HOST, request())).resolves.toEqual({ kind: "failed", reason: "the run's record was not found" });
      expect(await t.stored()).not.toHaveProperty("pendingRuntimeSwitch");
    }
  });

  it("the unit stays off the top-level history: its Org's row gives it a standing, not a row", async () => {
    const t = await unitHarness({ orgRows: [orgRow(null)] });
    await expect(t.catalog.listCatalogRows()).resolves.toEqual([]);
    await expect(t.catalog.getCatalogRow(HOST)).resolves.toBeNull();
    await expect(t.catalog.standingOf(HOST)).resolves.toBe("present");
    await fs.access(path.join(t.h.memoryDir, "agents", HOST, "run_metadata.json"));
  });
});
