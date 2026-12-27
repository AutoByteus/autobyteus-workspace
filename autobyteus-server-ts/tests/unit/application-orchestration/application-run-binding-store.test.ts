import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ApplicationPlatformStateStore } from "../../../src/application-storage/stores/application-platform-state-store.js";
import { createTestApplicationStorage } from "../../helpers/application-storage-composition.js";
import {
  APPLICATION_AGENT_TEAM_MEMBER_STORAGE_RUNTIME_KIND,
  ApplicationRunBindingStore,
} from "../../../src/application-orchestration/stores/application-run-binding-store.js";

const APPLICATION_ID = "local-package::binding-codec";

const buildTeamBinding = () => ({
  bindingId: "binding-1",
  applicationId: APPLICATION_ID,
  launchRequestId: "launch-1",
  status: "ATTACHED" as const,
  executionResourceRef: {
    source: "bundle" as const,
    kind: "AGENT_TEAM" as const,
    localId: "research-team",
  },
  runtime: {
    subject: "TEAM_RUN" as const,
    teamRunId: "team-run-1",
    definitionId: "team-definition-1",
    members: [{
      memberAddress: "/research/reviewer" as const,
      displayName: "Reviewer",
      agentRunId: "agent-run-1",
    }],
  },
  createdAt: "2026-08-26T08:00:00.000Z",
  updatedAt: "2026-08-26T08:00:00.000Z",
  terminatedAt: null,
  lastErrorMessage: null,
});

describe("ApplicationRunBindingStore current-schema projection", () => {
  let tempRoot: string;
  let platformStateStore: ApplicationPlatformStateStore;
  let store: ApplicationRunBindingStore;
  let databasePath: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "application-binding-codec-"));
    const storage = createTestApplicationStorage({
      appConfig: { getAppDataDir: () => tempRoot },
      applicationBundleService: {
        getApplicationById: async (applicationId: string) => (
          applicationId === APPLICATION_ID ? { id: applicationId, localApplicationId: "binding-codec" } : null
        ),
      } as never,
    });
    platformStateStore = storage.platformStateStore;
    store = new ApplicationRunBindingStore({ platformStateStore });
    databasePath = storage.layoutOf(APPLICATION_ID).platformDatabasePath;
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it("does not create platform state while reading an absent binding catalog", async () => {
    await expect(store.getBinding(APPLICATION_ID, "missing")).resolves.toBeNull();
    await expect(store.listBindings(APPLICATION_ID)).resolves.toEqual([]);
    await expect(fs.stat(databasePath)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("deletes a binding with its member rows; nothing to delete and no journal table yet are no-ops (autobyteus-80 UC-002)", async () => {
    await expect(store.deleteBinding(APPLICATION_ID, "binding-1")).resolves.toBeUndefined();
    await expect(fs.stat(databasePath)).rejects.toMatchObject({ code: "ENOENT" });
    await store.persistBinding(buildTeamBinding());
    await store.persistBinding({ ...buildTeamBinding(), bindingId: "binding-2", launchRequestId: "launch-2" });

    await store.deleteBinding(APPLICATION_ID, "binding-1");
    await store.deleteBinding(APPLICATION_ID, "binding-1");

    await expect(store.getBinding(APPLICATION_ID, "binding-1")).resolves.toBeNull();
    expect((await store.getBinding(APPLICATION_ID, "binding-2"))?.runtime.members).toHaveLength(1);
    const db = new DatabaseSync(databasePath, { readOnly: true });
    try {
      expect(db.prepare("SELECT binding_id FROM __autobyteus_run_binding_members").all()).toEqual([{ binding_id: "binding-2" }]);
    } finally {
      db.close();
    }
  });

  it("keeps former members in the record and only current members in the member rows (autobyteus-87)", async () => {
    const summaryOf = () => {
      const db = new DatabaseSync(databasePath, { readOnly: true });
      try {
        const row = db.prepare(`SELECT summary_json FROM __autobyteus_run_bindings WHERE binding_id = ?`)
          .get("binding-1") as { summary_json: string };
        return {
          runtime: (JSON.parse(row.summary_json) as { runtime: Record<string, unknown> }).runtime,
          rows: db.prepare(`SELECT agent_run_id FROM __autobyteus_run_binding_members`).all(),
        };
      } finally { db.close(); }
    };
    const team = buildTeamBinding();
    const former = (agentRunId: string, memberAddress: `/${string}` = "/gone") =>
      ({ memberAddress, displayName: memberAddress.slice(1), agentRunId });
    const withFormer = (...formerMembers: ReturnType<typeof former>[]) =>
      ({ ...team, runtime: { ...team.runtime, formerMembers } });
    // A record from before the field reads as it was, and an empty list is not written.
    await store.persistBinding(withFormer());
    expect(summaryOf().runtime).not.toHaveProperty("formerMembers");
    await expect(store.getBinding(APPLICATION_ID, "binding-1")).resolves.toEqual(team);

    // Former members' addresses need not be unique: the current member's, or one that left before.
    const current = team.runtime.members[0]!.memberAddress;
    const followed = withFormer(former("agent-run-removed", current), former("agent-run-removed-before", current));
    await store.persistBinding(followed);
    await expect(store.getBinding(APPLICATION_ID, "binding-1")).resolves.toEqual(followed);
    expect(summaryOf().rows).toEqual([{ agent_run_id: "agent-run-1" }]);

    await expect(store.persistBinding(withFormer(former("agent-run-1")))).rejects.toThrow("different Agent run IDs");
    await expect(store.persistBinding({ ...team, runtime: { ...team.runtime, formerMembers: "agent-run-removed" as never } }))
      .rejects.toThrow("formerMembers must be a list");
  });

  it("writes only the current summary shape while retaining the private physical role constant", async () => {
    await store.persistBinding(buildTeamBinding());

    const db = new DatabaseSync(databasePath, { readOnly: true });
    try {
      const summary = JSON.parse(String((db.prepare(
        `SELECT summary_json FROM __autobyteus_run_bindings WHERE binding_id = ?`,
      ).get("binding-1") as { summary_json: string }).summary_json)) as Record<string, unknown>;
      const runtime = summary.runtime as { members: Array<Record<string, unknown>> };
      expect(runtime.members[0]).toEqual({
        memberAddress: "/research/reviewer",
        displayName: "Reviewer",
        agentRunId: "agent-run-1",
      });
      expect(runtime.members[0]).not.toHaveProperty("runtimeKind");

      const physicalMember = db.prepare(
        `SELECT runtime_kind FROM __autobyteus_run_binding_members WHERE binding_id = ?`,
      ).get("binding-1") as { runtime_kind: string };
      expect(physicalMember.runtime_kind).toBe(APPLICATION_AGENT_TEAM_MEMBER_STORAGE_RUNTIME_KIND);
    } finally {
      db.close();
    }
  });

  it("projects an old superset without rewriting it and rejects missing retained identity", async () => {
    await store.persistBinding(buildTeamBinding());
    const db = new DatabaseSync(databasePath);
    try {
      const row = db.prepare(
        `SELECT summary_json FROM __autobyteus_run_bindings WHERE binding_id = ?`,
      ).get("binding-1") as { summary_json: string };
      const oldSuperset = JSON.parse(row.summary_json) as {
        runtime: { members: Array<Record<string, unknown>> };
      } & Record<string, unknown>;
      oldSuperset.ignoredLegacyAttribute = "retained-on-disk";
      oldSuperset.runtime.members[0]!.runtimeKind = "AGENT_TEAM_MEMBER";
      oldSuperset.runtime.members[0]!.ignoredLegacyAttribute = true;
      db.prepare(
        `UPDATE __autobyteus_run_bindings SET summary_json = ? WHERE binding_id = ?`,
      ).run(JSON.stringify(oldSuperset), "binding-1");
    } finally {
      db.close();
    }
    const beforeRead = await fs.readFile(databasePath);

    await expect(store.getBinding(APPLICATION_ID, "binding-1")).resolves.toEqual(buildTeamBinding());
    expect(await fs.readFile(databasePath)).toEqual(beforeRead);

    const invalidDb = new DatabaseSync(databasePath);
    try {
      const row = invalidDb.prepare(
        `SELECT summary_json FROM __autobyteus_run_bindings WHERE binding_id = ?`,
      ).get("binding-1") as { summary_json: string };
      const invalid = JSON.parse(row.summary_json) as {
        runtime: { members: Array<Record<string, unknown>> };
      };
      delete invalid.runtime.members[0]!.agentRunId;
      invalidDb.prepare(
        `UPDATE __autobyteus_run_bindings SET summary_json = ? WHERE binding_id = ?`,
      ).run(JSON.stringify(invalid), "binding-1");
    } finally {
      invalidDb.close();
    }

    await expect(store.getBinding(APPLICATION_ID, "binding-1"))
      .rejects.toThrow("agentRunId must be a non-empty string");
  });

  it("reads record D as DONE from a table made before the column, and adds the column when it writes D", async () => {
    await store.persistBinding(buildTeamBinding());
    const db = new DatabaseSync(databasePath);
    try {
      db.exec(`ALTER TABLE __autobyteus_run_bindings DROP COLUMN ended_as`);
    } finally {
      db.close();
    }
    const beforeRead = await fs.readFile(databasePath);

    await expect(store.listBindingActivity(APPLICATION_ID)).resolves.toEqual([
      { binding: buildTeamBinding(), endedAs: "DONE" },
    ]);
    expect(await fs.readFile(databasePath)).toEqual(beforeRead);

    const terminated = { ...buildTeamBinding(), status: "TERMINATED" as const, terminatedAt: "2026-08-26T09:00:00.000Z" };
    await store.persistBinding(terminated, { endedAs: "STOPPED" });
    await expect(store.listBindingActivity(APPLICATION_ID)).resolves.toEqual([
      { binding: terminated, endedAs: "STOPPED" },
    ]);

    // A later write without D keeps it: only an ending writes record D.
    await store.persistBinding({ ...terminated, updatedAt: "2026-08-26T09:30:00.000Z" });
    expect((await store.listBindingActivity(APPLICATION_ID))[0]?.endedAs).toBe("STOPPED");
  });

  it("keeps record D to DONE, STOPPED or FAILED", async () => {
    await store.persistBinding(buildTeamBinding());
    const terminated = { ...buildTeamBinding(), status: "TERMINATED" as const, terminatedAt: "2026-08-26T09:00:00.000Z" };
    await store.persistBinding(terminated, { endedAs: "FAILED" });
    expect((await store.listBindingActivity(APPLICATION_ID))[0]?.endedAs).toBe("FAILED");

    const db = new DatabaseSync(databasePath);
    try {
      expect(() => db.prepare(`UPDATE __autobyteus_run_bindings SET ended_as = 'WORKING'`).run()).toThrow(/CHECK/);
    } finally {
      db.close();
    }
  });
});
