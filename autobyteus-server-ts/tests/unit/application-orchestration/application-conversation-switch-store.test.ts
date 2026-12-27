import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ConversationSwitch } from "../../../src/application-orchestration/domain/conversation-switch.js";
import { ApplicationConversationSwitchStore } from "../../../src/application-orchestration/stores/application-conversation-switch-store.js";
import { ApplicationLaunchOverrideStore } from "../../../src/application-orchestration/stores/application-launch-override-store.js";
import { ApplicationRunBindingStore } from "../../../src/application-orchestration/stores/application-run-binding-store.js";
import { createTestApplicationStorage, type TestApplicationStorage } from "../../helpers/application-storage-composition.js";

const APPLICATION_ID = "local-package::waiting-switches";
const SAVED = "2026-12-26T10:00:00.000Z";
const LATER = "2026-12-26T11:00:00.000Z";

const row = (bindingId: string, memberAddress: string, over: Partial<ConversationSwitch> = {}): ConversationSwitch => ({
  bindingId, memberAddress, agentDefinitionId: "writer", savedAt: SAVED, runtimeKind: "autobyteus", llmModelIdentifier: "model-a", llmConfig: null, ...over,
});
const override = (slotKey: string, updatedAt = SAVED) => ({ slotKey, launchOverride: null, updatedAt });

describe("ApplicationConversationSwitchStore (waiting switches, autobyteus-98)", () => {
  let tempRoot: string;
  let storage: TestApplicationStorage;
  let switches: ApplicationConversationSwitchStore;
  let overrides: ApplicationLaunchOverrideStore;
  let bindings: ApplicationRunBindingStore;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "application-conversation-switches-"));
    storage = createTestApplicationStorage({
      appConfig: { getAppDataDir: () => tempRoot },
      applicationBundleService: {
        getApplicationById: async (applicationId: string) => (
          applicationId === APPLICATION_ID ? { id: applicationId, localApplicationId: "waiting-switches" } : null
        ),
      } as never,
    });
    const { platformStateStore } = storage;
    switches = new ApplicationConversationSwitchStore({ platformStateStore });
    overrides = new ApplicationLaunchOverrideStore({ platformStateStore });
    bindings = new ApplicationRunBindingStore({ platformStateStore });
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it("has nothing to read or remove where no Save wrote a switch, and creates no database for it", async () => {
    await expect(switches.listForBinding(APPLICATION_ID, "b1")).resolves.toEqual([]);
    await expect(switches.listBindingIds(APPLICATION_ID)).resolves.toEqual([]);
    await expect(switches.remove(APPLICATION_ID, { bindingId: "b1", memberAddress: "" })).resolves.toBeUndefined();
    await expect(fs.stat(storage.layoutOf(APPLICATION_ID).platformDatabasePath)).rejects.toMatchObject({ code: "ENOENT" });

    await overrides.upsertOverride(APPLICATION_ID, override("writer"));
    await expect(switches.listForBinding(APPLICATION_ID, "b1")).resolves.toEqual([]);
  });

  it("keeps one switch per conversation, written and replaced with the Save that asks for it", async () => {
    await overrides.upsertOverride(APPLICATION_ID, override("team"), [
      row("b1", "", { llmConfig: { effort: "high" } }), row("b2", "/writer"), row("b2", "/reader"),
    ]);
    await expect(switches.listForBinding(APPLICATION_ID, "b1")).resolves.toEqual([row("b1", "", { llmConfig: { effort: "high" } })]);
    await expect(switches.listForBinding(APPLICATION_ID, "b2")).resolves.toEqual([row("b2", "/reader"), row("b2", "/writer")]);
    await expect(switches.listBindingIds(APPLICATION_ID)).resolves.toEqual(["b1", "b2"]);

    // A newer Save counts, whichever agent it was for: an update can put another one at the address.
    const newer = row("b1", "", { agentDefinitionId: "new-writer", llmModelIdentifier: "model-b", savedAt: LATER });
    await overrides.upsertOverride(APPLICATION_ID, override("team", LATER), [newer]);
    await expect(switches.listForBinding(APPLICATION_ID, "b1")).resolves.toEqual([newer]);
  });

  it("writes a Reset's switches too, also when there was no saved choice to remove", async () => {
    await overrides.removeOverride(APPLICATION_ID, "writer", [row("b1", "")]);
    // No database yet: a Reset of an application without any state has no conversation either.
    await expect(switches.listForBinding(APPLICATION_ID, "b1")).resolves.toEqual([]);

    await bindings.persistBinding({
      bindingId: "b1", applicationId: APPLICATION_ID, launchRequestId: "launch-1", status: "ATTACHED",
      executionResourceRef: { source: "bundle", kind: "AGENT", localId: "writer" },
      runtime: { subject: "AGENT_RUN", agentRunId: "run-1", definitionId: "d", members: [] },
      createdAt: SAVED, updatedAt: SAVED, terminatedAt: null, lastErrorMessage: null,
    });
    await overrides.removeOverride(APPLICATION_ID, "writer", [row("b1", "")]);
    await expect(switches.listForBinding(APPLICATION_ID, "b1")).resolves.toEqual([row("b1", "")]);
  });

  it("removes the switch saved at the named time only, so an older attempt leaves a newer Save's switch", async () => {
    await overrides.upsertOverride(APPLICATION_ID, override("writer"), [row("b1", "", { savedAt: LATER })]);

    await switches.remove(APPLICATION_ID, { bindingId: "b1", memberAddress: "", savedAt: SAVED });
    await expect(switches.listForBinding(APPLICATION_ID, "b1")).resolves.toHaveLength(1);

    await switches.remove(APPLICATION_ID, { bindingId: "b1", memberAddress: "", savedAt: LATER });
    await expect(switches.listForBinding(APPLICATION_ID, "b1")).resolves.toEqual([]);
  });

  it("removes whichever switch a conversation has when no time is named (a pick), and no other conversation's", async () => {
    await overrides.upsertOverride(APPLICATION_ID, override("team"), [row("b2", "/writer"), row("b2", "/reader")]);

    await switches.remove(APPLICATION_ID, { bindingId: "b2", memberAddress: "/writer" });

    await expect(switches.listForBinding(APPLICATION_ID, "b2")).resolves.toEqual([row("b2", "/reader")]);
  });

  it("removes a deleted binding's switches with the binding", async () => {
    await bindings.persistBinding({
      bindingId: "b1", applicationId: APPLICATION_ID, launchRequestId: "launch-1", status: "TERMINATED",
      executionResourceRef: { source: "bundle", kind: "AGENT", localId: "writer" },
      runtime: { subject: "AGENT_RUN", agentRunId: "run-1", definitionId: "d", members: [] },
      createdAt: SAVED, updatedAt: SAVED, terminatedAt: SAVED, lastErrorMessage: null,
    });
    await overrides.upsertOverride(APPLICATION_ID, override("writer"), [row("b1", ""), row("b2", "")]);

    await bindings.deleteBinding(APPLICATION_ID, "b1");

    await expect(switches.listBindingIds(APPLICATION_ID)).resolves.toEqual(["b2"]);
  });
});
