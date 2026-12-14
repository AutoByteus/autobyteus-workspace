import { afterEach, describe, expect, it, vi } from "vitest";
import { UpdatePass } from "../../../src/update-notifications/services/update-pass.js";
import { UpdateNotificationService } from "../../../src/update-notifications/services/update-notification-service.js";
import { runtimeUpdateSource } from "../../../src/update-notifications/services/runtime-update-source.js";
import type { UpdateNotificationRecord } from "../../../src/update-notifications/domain/update-notification.js";
import { AGY, build, CLAUDE, CODEX, GROK, settle } from "../runtime-management/agent-runtimes/agent-runtime-status-fixtures.js";
import { FakeNodeInstaller } from "../runtime-management/agent-runtimes/fake-node-installer.js";

/**
 * autobyteus-344 DS-005 (AR-001, C-11): what the notification of an agent runtime says after the node rolled back a
 * version that did not start, at the next check and the next pass, until a newer version replaces it; and after the
 * owner went back to the previous version. Real `UpdatePass`, `UpdateNotificationService`, `runtimeUpdateSource` and
 * `AgentRuntimeStatusService`; the node installs are a fake installer whose operations settle when the test says so.
 */
const MINUTE = 60_000;
const INTERVAL_MINUTES = 60;
const FAILURE = "claude 2.1.350 did not start on this node; 1.0.0 is in use again.";

const harness = () => {
  const installer = new FakeNodeInstaller();
  const status = build({ installer });
  for (const kind of [CODEX, AGY, GROK]) installer.newest.set(kind, "1.0.0");
  installer.newest.set(CLAUDE, "2.1.350");
  let offsetMs = 0;
  const now = () => new Date(Date.now() + offsetMs);
  let records: UpdateNotificationRecord[] = [];
  const notifications = new UpdateNotificationService({
    sources: [],
    store: { read: async () => structuredClone(records), write: async (next) => { records = structuredClone(next); } },
    publish: vi.fn(),
    now,
  });
  notifications.setRuntimeSource(runtimeUpdateSource(status.service));
  status.service.setUpdateStateListener(() => { void notifications.reconcile(); });
  const pass = new UpdatePass({
    packages: { listGitHubSourceUpdateStates: async () => [], checkAgentPackageUpdates: async () => [], updateAgentPackage: async () => undefined } as never,
    skillSources: { listGitHubSourceUpdateStates: async () => [], checkGitHubSkillSourceUpdates: async () => undefined, updateGitHubSkillSource: async () => undefined } as never,
    runtimes: status.service,
    notifications,
    settings: { intervalMinutes: () => INTERVAL_MINUTES, isAutomatic: (kind) => kind === "AGENT_RUNTIME" },
    checks: { isEnabled: () => true },
    gate: { isBlocked: () => false },
    now,
    random: () => 0,
  });
  const claude = async () => (await notifications.listNotifications()).find((view) => view.sourceId === CLAUDE);
  /** Runs one pass; an operation it starts settles with `outcome` (copies changed first, as the installer does). */
  const runPass = async (settleWith?: () => void) => {
    const started = installer.started.length;
    const running = pass.run();
    if (settleWith) {
      await vi.waitFor(() => expect(installer.started.length).toBe(started + 1));
      settleWith();
    }
    await running;
    await settle(); await settle();
    await notifications.reconcile();
  };
  const later = (minutes: number) => { offsetMs += minutes * MINUTE; };
  return { installer, status, notifications, claude, runPass, later, get records() { return records; } };
};

afterEach(() => { vi.restoreAllMocks(); });

describe("Agent-runtime notifications after a node rollback (autobyteus-344 DS-005, C-11)", () => {
  it("keeps the failure on the notification at the next check and pass, without retrying, until a newer version replaces it", async () => {
    const h = harness();
    await h.status.service.checkAll();
    await settle();
    await h.notifications.reconcile();
    expect(await h.claude()).toMatchObject({ installedRevision: "1.0.0", latestRevision: "2.1.350", state: "WAITING", outcome: null });

    // The automatic update installs 2.1.350, which does not start: the installer rolls back and skips it.
    await h.runPass(() => {
      expect(h.installer.started.at(-1)).toMatchObject({ what: "update", kind: CLAUDE, args: ["/bin/claude_agent_sdk", "1.0.0", "2.1.350"] });
      h.installer.copies.set(CLAUDE, { previousVersion: null, skipped: { version: "2.1.350", reason: "failedCheck" } });
      h.installer.started.at(-1)!.settle({ result: "failed", error: FAILURE });
    });
    const failed = await h.claude();
    expect(failed).toMatchObject({
      installedRevision: "1.0.0", latestRevision: "2.1.350", state: "WAITING", outcome: "AUTO_FAILED", outcomeReason: FAILURE, read: false,
    });

    // The next check still reports 2.1.350 as the newest; the next pass after the retry interval is refused
    // (VERSION_SKIPPED), records nothing and installs nothing: the failure stays as it was.
    h.later(INTERVAL_MINUTES + 1);
    await h.runPass();
    expect(h.status.row(CLAUDE)).toMatchObject({ latestVersion: "2.1.350", skippedVersion: { version: "2.1.350", reason: "failedCheck" } });
    expect(h.installer.started).toHaveLength(1);
    expect(await h.claude()).toEqual(failed);

    // A newer version replaces it: a new notification, and the pass installs it.
    h.installer.newest.set(CLAUDE, "2.1.351");
    h.later(INTERVAL_MINUTES + 1);
    await h.runPass(() => {
      expect(h.installer.started.at(-1)).toMatchObject({ what: "update", kind: CLAUDE, args: ["/bin/claude_agent_sdk", "1.0.0", "2.1.351"] });
      vi.mocked(h.status.strategies[1]!.readVersion).mockResolvedValue("2.1.351");
      h.installer.copies.set(CLAUDE, { previousVersion: "1.0.0", skipped: null });
      h.installer.started.at(-1)!.settle({ result: "installed", version: "2.1.351" });
    });
    expect(await h.claude()).toMatchObject({ latestRevision: "2.1.351", state: "HANDLED", handledRevision: "2.1.351", outcome: "AUTO_UPDATED" });
  });

  it("after Use previous version, no notice comes back for the version the owner left, and nothing reinstalls it", async () => {
    const h = harness();
    vi.mocked(h.status.strategies[1]!.readVersion).mockResolvedValue("2.1.350");
    h.installer.copies.set(CLAUDE, { previousVersion: "1.0.0", skipped: null });
    await h.status.service.checkAll();
    await settle();
    await h.notifications.reconcile();
    expect(await h.claude()).toBeUndefined();

    h.status.service.startUsePrevious(CLAUDE);
    vi.mocked(h.status.strategies[1]!.readVersion).mockResolvedValue("1.0.0");
    h.installer.copies.set(CLAUDE, { previousVersion: "2.1.350", skipped: { version: "2.1.350", reason: "wentBack" } });
    h.installer.started.at(-1)!.settle({ result: "installed", version: "1.0.0" });
    await settle(); await settle();
    expect(h.status.row(CLAUDE)).toMatchObject({ installedVersion: "1.0.0", latestVersion: "2.1.350" });

    // At the next check and pass: the source reports the installed version as the newest, so no "2.1.350 available".
    h.later(INTERVAL_MINUTES + 1);
    await h.runPass();
    expect(await h.claude()).toBeUndefined();
    expect(h.installer.started.map((entry) => entry.what)).toEqual(["usePrevious"]);
  });
});
