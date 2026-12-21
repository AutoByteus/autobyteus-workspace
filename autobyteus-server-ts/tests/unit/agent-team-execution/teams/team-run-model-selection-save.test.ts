import { SETTINGS_LAUNCH_SOURCE } from "../../../../src/agent-collaboration/domain/launch-configuration-source.js";
const settingsSave = { mayStop: "none", launchSource: SETTINGS_LAUNCH_SOURCE } as const;
import { testViewStreams } from "../../../helpers/view-streams.js";
import { teamMembershipTestCollaborators } from "../../../helpers/team-membership-test-collaborators.js";
import { NOT_DELEGATED } from "../../../helpers/run-collaboration.js";
import { noDelegations, openTaskRecords } from "../../../helpers/no-delegations.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import "reflect-metadata";
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FlatTeamExecutionFactory } from '../../../../src/agent-team-execution/local/flat-team-execution-factory.js';
import { MemberExecutionContextBuilder } from '../../../../src/agent-team-execution/services/member-team-context-builder.js';
import { AgentTeamRunManager } from '../../../../src/agent-team-execution/services/agent-team-run-manager.js';
import { RunModelSelectionService } from '../../../../src/llm-management/services/run-model-selection-service.js';
import { testAgentNode, testExecutionTree } from '../../../fixtures/current-team-run-fixtures.js';
import { StudioRunModelConfigService } from '../../../../src/run-history/services/studio-run-model-config-service.js';
import { AgentTeamRunResolver } from '../../../../src/api/graphql/types/agent-team-run.js';
import { AgentMemoryLayout } from '../../../../src/agent-memory/store/agent-memory-layout.js';
import { TeamRunExecutionTreeStore } from '../../../../src/run-history/store/team-run-execution-tree-store.js';
import type { DelegatedFrom } from '../../../../src/run-history/store/agent-run-metadata-types.js';

const SETTINGS = { origin: 'settings', fallbacks: [] };
import { writeAttachmentSidecars } from '../../../fixtures/current-attachment-package-fixtures.js';
import { NO_FILES_RECEIVED, NO_ON_DEMAND_MODELS, NO_PEER_CHANNEL, OFFERED_MODEL_EXECUTION_FACTORY } from "../../../helpers/explicit-host-collaborators.js";
const view = (rows: any[]) => ({ offeredModels: rows,
  findExactCurrent: (id: string) => rows.find((row) => row.model_identifier === id) ?? null });

const memoryDirs: string[] = [];
afterEach(async () => { await Promise.all(memoryDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true }))); });

/**
 * Save admits only a current Team package (strict startup admission scans the memory dir), so
 * the stored Team is a real admitted package on disk; reads and writes go through the
 * controlled store below.
 */
const harness = async (physicalOutcome = 'committed', readback = 'ok', runtimeKind = 'codex_app_server', delegatedFrom?: DelegatedFrom) => {
  let saved: any = testExecutionTree({ rootTeamRunId: 'root', coordinatorAddress: '/member', children: [testAgentNode('/member', { platformAgentRunId: 'retained-provider-id' })] });
  saved = structuredClone(saved);
  if (delegatedFrom) saved.delegatedFrom = delegatedFrom;
  // A copy of the configured member: it records the member's snapshot from when it started (set below).
  saved.rootTeam.taskExecutions = [{ address: '/member', agentRunId: 'retained-task', platformAgentRunId: 'platform-task',
    delegatorAgentRunId: 'run-member', startedAt: '2026-09-01T00:00:00.000Z' }];
  const root = saved.rootTeam.defaultLaunchConfiguration;
  root.runtimeKind = runtimeKind; root.llmModelIdentifier = 'small'; root.workspaceRootPath = '/workspace'; root.llmConfig = null;
  const member = saved.rootTeam.members[0].launchConfiguration;
  Object.assign(member, root, { llmModelIdentifier: 'large' });
  saved.rootTeam.taskExecutions[0].source = { kind: 'agent', agentDefinitionId: saved.rootTeam.members[0].agentDefinitionId,
    launchConfiguration: { ...member }, launchSource: { origin: 'configured', fallbacks: [] } };
  let attempted = false;
  const read = vi.fn(async () => {
    if (attempted && readback === 'throws') throw new Error('post-write read unavailable');
    return attempted && readback === 'missing' ? null : saved;
  });
  const write = vi.fn(async (_dir, next) => {
    attempted = true;
    if (physicalOutcome !== 'not_committed') saved = next;
    return { outcome: physicalOutcome };
  });
  const catalog = { runtimeModelSelectionCatalog: vi.fn(async () => view(['small','equal','large'].map(model_identifier => ({ model_identifier } as any)))) };
  const capacity = { resolveMany: vi.fn(() => ({ small: 128000, equal: 128000, large: 272000 })) };
  const flatTeamExecutionFactory = new FlatTeamExecutionFactory({ executionFactory: OFFERED_MODEL_EXECUTION_FACTORY });
  const memberExecutionContextBuilder = new MemberExecutionContextBuilder({} as any, NOT_DELEGATED);
  const memoryDir = await fs.mkdtemp(path.join(os.tmpdir(), 'model-save-unit-'));
  memoryDirs.push(memoryDir);
  const packageDir = new AgentMemoryLayout(memoryDir).getTeamDirPath({ rootTeamRunId: 'root', ancestorTeamRunIds: [] });
  await new TeamRunExecutionTreeStore().write(packageDir, saved);
  writeAttachmentSidecars(packageDir, 'team');
  const manager = new AgentTeamRunManager({ ...teamMembershipTestCollaborators(), remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED, delegationIndex: noDelegations(), viewStreams: testViewStreams(), taskRecords: openTaskRecords(), memoryDir, flatTeamExecutionFactory, memberExecutionContextBuilder,
    executionTreeStore: { read, write } as any, modelSelectionValidator: new RunModelSelectionService(catalog, NO_ON_DEMAND_MODELS, capacity) });
  return { manager, read, write, capacity, saved: () => saved };
};
describe('configured Team model selection Save', () => {
  it('rejects a non-admitted root before model selection or writing', async () => {
    const h = await harness();
    const result = await h.manager.updateSelections({ ...settingsSave, teamRunId: 'not-admitted', selectionPatches: [] });
    expect(result).toMatchObject({ outcome: 'NOT_FOUND', success: false });
    expect(h.write).not.toHaveBeenCalled();
    expect(h.capacity.resolveMany).not.toHaveBeenCalled();
  });
  it('validates every native original baseline independently: a decreasing model on a configured member hands over instead of being refused (autobyteus-53 AC-004, AC-008), while the Team default (no session, DEC-007) is checked but never reads capacity', async () => {
    const h = await harness('committed', 'ok', 'autobyteus');
    const result = await h.manager.updateSelections({ ...settingsSave, teamRunId: 'root', selectionPatches: [
      { scopeKind: 'CONFIGURED_TEAM', scopeAddress: '/', runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: 'equal', llmConfig: null },
      { scopeKind: 'CONFIGURED_AGENT', scopeAddress: '/member', runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: 'equal', llmConfig: null },
    ] });
    expect(result).toMatchObject({ outcome: 'UPDATED', success: true, fieldErrors: [] });
    expect(h.write).toHaveBeenCalledTimes(1);
    const member = h.saved().rootTeam.members[0];
    expect(member.launchConfiguration).toMatchObject({ llmModelIdentifier: 'equal' });
    expect(member.platformAgentRunId).toBeNull();
    expect(member.pendingRuntimeSwitch).toEqual({ switchId: expect.any(String),
      from: { runtimeKind: 'autobyteus', llmModelIdentifier: 'large', llmConfig: null, platformAgentRunId: 'retained-provider-id' } });
    // Only the member's (not-`no_session`) scope reads native capacity; the Team default accepts its own edit directly.
    expect(h.capacity.resolveMany).toHaveBeenCalledTimes(1);
  });
  it('autobyteus-18 AC-005: a stopped Team run a peer node delegated here saves a configured member\'s runtime switch with its pending switch, as a local Team, and keeps its back-link', async () => {
    const peer: DelegatedFrom = { delegatingRun: { kind: 'agent', runId: 'peer-delegating-run' }, delegatorAgentRunId: 'peer-delegator', nodeId: 'peer-node' };
    const h = await harness('committed', 'ok', 'codex_app_server', peer);
    const result = await h.manager.updateSelections({ ...settingsSave, teamRunId: 'root', selectionPatches: [
      { scopeKind: 'CONFIGURED_AGENT', scopeAddress: '/member', runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: 'large', llmConfig: null },
    ] });
    expect(result).toMatchObject({ outcome: 'UPDATED', success: true, fieldErrors: [] });
    expect(h.write).toHaveBeenCalledTimes(1);
    const member = h.saved().rootTeam.members[0];
    expect(member.launchConfiguration).toMatchObject({ runtimeKind: 'autobyteus', llmModelIdentifier: 'large' });
    expect(member.platformAgentRunId).toBeNull();
    expect(member.pendingRuntimeSwitch).toEqual({ switchId: expect.any(String),
      from: { runtimeKind: 'codex_app_server', llmModelIdentifier: 'large', llmConfig: null, platformAgentRunId: 'retained-provider-id' } });
    expect(h.saved().delegatedFrom).toEqual(peer);
  });
  it('an unavailable model on one scope refuses the whole save and writes nothing, independently of another scope’s valid selection (does not omit an incompatible child)', async () => {
    const h = await harness('committed', 'ok', 'autobyteus'); const original = structuredClone(h.saved());
    const result = await h.manager.updateSelections({ ...settingsSave, teamRunId: 'root', selectionPatches: [
      { scopeKind: 'CONFIGURED_TEAM', scopeAddress: '/', runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: 'equal', llmConfig: null },
      { scopeKind: 'CONFIGURED_AGENT', scopeAddress: '/member', runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: 'missing', llmConfig: null },
    ] });
    expect(result).toMatchObject({ outcome: 'MODEL_UNAVAILABLE', success: false,
      message: expect.stringContaining("'missing' is not offered by AutoByteus now") });
    expect(h.write).not.toHaveBeenCalled(); expect(h.saved()).toEqual(original);
  });
  it('commits one native tree preserving configured identities and task records; later Save uses new baseline, and a decreasing Team default (no session) is still accepted directly (DEC-007)', async () => {
    const h = await harness('committed', 'ok', 'autobyteus'); const original = structuredClone(h.saved());
    const patch = { scopeKind: 'CONFIGURED_TEAM' as const, scopeAddress: '/', runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: 'large', llmConfig: null };
    expect((await h.manager.updateSelections({ ...settingsSave, teamRunId: 'root', selectionPatches: [patch] })).outcome).toBe('UPDATED');
    expect(h.write).toHaveBeenCalledTimes(1);
    // The edit is the team's own launch, recorded as the Settings edit (V-11).
    expect(h.saved()).toEqual({ ...original, rootTeam: { ...original.rootTeam, defaultLaunchSource: SETTINGS, defaultLaunchConfiguration: { ...original.rootTeam.defaultLaunchConfiguration, llmModelIdentifier: 'large' } } });
    const decreased = await h.manager.updateSelections({ ...settingsSave, teamRunId: 'root', selectionPatches: [{ ...patch, llmModelIdentifier: 'small' }] });
    expect(decreased.outcome).toBe('UPDATED');
    expect(h.write).toHaveBeenCalledTimes(2);
    expect(h.saved().rootTeam.defaultLaunchConfiguration).toMatchObject({ llmModelIdentifier: 'small' });
  });
  it.each(['committed', 'finalization_indeterminate', 'not_committed'].flatMap(physicalOutcome =>
    ['ok', 'throws', 'missing'].map(readback => ({ physicalOutcome, readback }))))(
    'preserves $physicalOutcome / $readback through Team owner, Studio and resolver', async ({ physicalOutcome, readback }) => {
      const h = await harness(physicalOutcome, readback);
      const original = structuredClone(h.saved());
      const service = new StudioRunModelConfigService({
        modelSelectionService: { listOptions: vi.fn(), listOptionsMany: vi.fn() },
        applicationRunOwnership: {
          hasLiveRunOwnership: vi.fn(async () => false),
        },
        agentResumeConfigService: { getAgentRunResumeConfig: vi.fn() },
        agentRunService: { updateSelection: vi.fn(), updateStoppedSelection: vi.fn() },
        teamResumeConfigService: { getTeamRunResumeConfig: vi.fn(async () => ({
          teamRunId: 'root', executionTree: original, isActive: false, displayName: null,
          liveSequenceId: null, baseChangeSequence: 0, lastMessageChangeSequence: null,
          modelConfigEditability: { editable: true, reason: null },
        })) },
        teamRunService: { updateSelections: input => h.manager.updateSelections(input) },
        launchSaved: () => undefined,
      });
      const response = await AgentTeamRunResolver.prototype.updateTeamRunSelections.call(
        { runModelConfigService: service } as never,
        { teamRunId: 'root', selectionPatches: [{ scopeKind: 'CONFIGURED_TEAM', scopeAddress: '/', runtimeKind: RuntimeKind.CODEX_APP_SERVER,
          llmModelIdentifier: 'large', llmConfig: null }] },
      );
      const expected = physicalOutcome === 'not_committed' ? 'PERSISTENCE_FAILED'
        : physicalOutcome === 'finalization_indeterminate' || readback !== 'ok'
          ? 'PERSISTENCE_INDETERMINATE' : 'UPDATED';
      expect(response).toMatchObject({ outcome: expected, success: expected === 'UPDATED',
        isActive: false, editability: { editable: true, reason: null }, fieldErrors: [],
        canonicalExecutionTree: { root_team: { default_launch_configuration: {
          llm_model_identifier: readback === 'ok' && physicalOutcome !== 'not_committed' ? 'large' : 'small',
          llm_config: null,
        } } },
      });
      expect(h.write).toHaveBeenCalledTimes(1);
      expect(h.saved()).toEqual(physicalOutcome === 'not_committed' ? original : {
        ...original, rootTeam: { ...original.rootTeam, defaultLaunchSource: SETTINGS, defaultLaunchConfiguration: {
          ...original.rootTeam.defaultLaunchConfiguration, llmModelIdentifier: 'large',
        } },
      });
    },
  );

});

describe("whole-Team changes under the root transition", () => {
  const request = (mayStop: "none" | "idle" | "all", model = "large") => ({
    teamRunId: "root", mayStop, launchSource: { origin: "delegator", chooser: "manager", fallbacks: [] } as const,
    selectionPatches: [{ scopeKind: "CONFIGURED_TEAM" as const, scopeAddress: "/", runtimeKind: RuntimeKind.CODEX_APP_SERVER,
      llmModelIdentifier: model, llmConfig: null }],
  });
  const live = async (busy = true, outcome = "committed") => {
    const h = await harness(outcome);
    const terminate = vi.fn(async (_quiet?: null, fenced?: (address: string) => void) => {
      fenced?.("/member");
      return { accepted: true };
    });
    const quiet = vi.fn(async () => busy ? null : { finish: terminate, cancel: vi.fn() });
    const root = { isActive: () => true, terminate, getExecutionTreeSnapshot: h.saved, tryPrepareShutdownIfQuiet: quiet,
      getLeafAgentStatusSnapshots: () => [{ execution: { memberAddress: "/member" }, details: { status: busy ? "running" : "idle", backgroundTasksRunning: 0 } }] };
    vi.spyOn(h.manager, "getManagedTeamRun").mockImplementation(() => terminate.mock.calls.length ? null : root as never);
    return { ...h, terminate, quiet };
  };

  it("does not stop a live team for Settings, invalid or unchanged choices, or without permission to cut off its work", async () => {
    const h = await live();
    expect((await h.manager.updateSelections(request("none"))).outcome).toBe("RUN_ACTIVE");
    expect((await h.manager.updateSelections(request("all", "missing"))).success).toBe(false);
    expect((await h.manager.updateSelections(request("all", "small"))).outcome).toBe("UNCHANGED");
    expect(await h.manager.updateSelections(request("idle"))).toMatchObject({ outcome: "MEMBERS_RUNNING", runningMemberAddresses: ["/member"] });
    expect(h.terminate).not.toHaveBeenCalled();
    expect(h.write).not.toHaveBeenCalled();
  });

  it.each(["idle", "all"] as const)("stops (%s), writes once and releases the transition on the new choice", async permission => {
    const h = await live(permission === "all");
    let waiting!: Promise<unknown>;
    h.terminate.mockImplementationOnce(async (_quiet, fenced) => {
      fenced?.("/member");
      waiting = h.manager.withInactiveHistoryMutation("root", async () => h.saved().rootTeam.defaultLaunchConfiguration.llmModelIdentifier);
      return { accepted: true };
    });
    const result = await h.manager.updateSelections(request(permission));
    expect(result).toMatchObject({ outcome: "UPDATED", stopped: { team: true, interruptedAddresses: permission === "all" ? ["/member"] : [] } });
    expect(await waiting).toEqual({ kind: "completed", value: "large" });
    expect(h.saved().rootTeam.defaultLaunchSource).toMatchObject({ origin: "delegator", chooser: "manager" });
    expect(h.write).toHaveBeenCalledOnce();
  });

  it.each(["fence", "finish", "throw"])("only reports work cut off before a failed whole-Team stop (%s)", async stage => {
    const h = await live();
    const recorded = vi.fn();
    h.terminate.mockImplementationOnce(async (_quiet, fenced) => {
      if (stage !== "fence") fenced?.("/member");
      if (stage === "throw") throw new Error("release failed");
      return { accepted: false };
    });
    expect(await h.manager.updateSelections(request("all"), recorded)).toMatchObject({
      outcome: "STOP_FAILED", stopped: { team: false, interruptedAddresses: stage === "fence" ? [] : ["/member"] },
    });
    expect(h.write).not.toHaveBeenCalled();
    expect(recorded).not.toHaveBeenCalled();
  });

  it.each(["committed", "not_committed"])("preserves the write outcome (%s) and interruptions if the end record throws", async outcome => {
    const h = await live(true, outcome);
    const recorded = vi.fn(async () => { throw new Error("record failed"); });
    expect(await h.manager.updateSelections(request("all"), recorded)).toMatchObject({
      outcome: outcome === "committed" ? "UPDATED" : "PERSISTENCE_FAILED",
      stopped: { team: true, interruptedAddresses: ["/member"] }, message: expect.stringContaining("Could not record the Team stop"),
    });
    expect(h.write).toHaveBeenCalledOnce();
  });

  it("reports the stop even if the write failed", async () => {
    const h = await live(true, "not_committed");
    const recorded = vi.fn(async () => {});
    expect(await h.manager.updateSelections(request("all"), recorded)).toMatchObject({
      outcome: "PERSISTENCE_FAILED", stopped: { team: true, interruptedAddresses: ["/member"] },
    });
    expect(recorded).toHaveBeenCalledOnce();
  });
});
