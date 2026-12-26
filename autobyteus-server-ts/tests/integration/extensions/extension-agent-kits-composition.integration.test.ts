/**
 * Who may call an extension's tool, as the Studio composes it (REQ-007, AC-008): `composeExtensionAgentKits` gives the
 * gateway the real application run lookup store, so a run an application's binding owns is refused before any extension
 * is asked, and a user's run reaches the extension with its agent's name, read from the live run's definition. Only the
 * process's run manager and the extension manager are stand-ins.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentRunManager } from "../../../src/agent-execution/services/agent-run-manager.js";
import { ApplicationRunLookupStore } from "../../../src/application-orchestration/stores/application-run-lookup-store.js";
import { composeExtensionAgentKits } from "../../../src/compositions/extension-agent-kits-composition.js";
import { readDeclaredAgentTools } from "../../../src/declared-agent-tools/declared-agent-tool.js";
import { getProcessExtensionToolGateway } from "../../../src/extensions/agent-kits/extension-agent-kits-process-binding.js";
import { extensionAgentKit } from "../../../src/extensions/domain/extension-agent-kit.js";
import { createTestApplicationStorage } from "../../helpers/application-storage-composition.js";

const APP = "bundle-app__pkg__lead-radar";
const APP_RUN = "lead_radar_run_1";
const USER_RUN = "user_run_1";

const kit = extensionAgentKit("probe", readDeclaredAgentTools([{
  name: "probe_say", description: "Says the words.",
  inputSchema: { type: "object", required: ["text"], properties: { text: { type: "string" } } },
}]), [], null);
const answer = { content: [{ type: "text" as const, text: "said" }] };

describe("extension agent kits composition: an application's run", () => {
  let tempRoot: string;
  let release: (() => void) | null = null;
  const callAgentTool = vi.fn(async (): Promise<unknown> => answer);

  beforeEach(async () => {
    // One live run of the user's; the process's run manager is otherwise not set up here.
    vi.spyOn(AgentRunManager, "getInstance").mockReturnValue({
      getActiveRun: (runId: string) => (runId === USER_RUN ? { config: { agentDefinitionId: "operator" } } : null),
    } as never);
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "extension-agent-kits-composition-"));
    callAgentTool.mockClear();
    const storage = createTestApplicationStorage({
      appConfig: { getAppDataDir: () => tempRoot },
      applicationBundleService: { getApplicationById: vi.fn(async () => null) } as never,
    });
    const runLookup = new ApplicationRunLookupStore({ globalPlatformStateStore: storage.globalPlatformStateStore });
    runLookup.replaceBindingLookups(APP, "binding-1", [APP_RUN]);
    const composed = composeExtensionAgentKits();
    release = composed.release;
    await composed.load({
      extensions: {
        installedIds: async () => ["probe"],
        agentKitOf: async () => kit,
        onAgentKitMayHaveChanged: () => () => undefined,
        calls: { callAgentTool },
      } as never,
      runLookup,
      agentDefinitions: { getAgentDefinitionById: vi.fn(async (id: string) => (id === "operator" ? { name: "Operator" } : null)) as never },
    });
  });

  afterEach(async () => {
    release?.();
    release = null;
    vi.restoreAllMocks();
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  const call = (runId: string) => getProcessExtensionToolGateway()
    .invoke({ extensionId: "probe", toolName: "probe_say", runId, arguments: { text: "hi" } });

  it("is refused by name without asking the extension, while a user's run is passed on with its agent's name", async () => {
    await expect(call(APP_RUN)).rejects.toThrow("Extensions' tools are not available to an application's agents.");
    expect(callAgentTool).not.toHaveBeenCalled();

    await expect(call(USER_RUN)).resolves.toEqual(answer);
    expect(callAgentTool.mock.calls).toEqual([
      ["probe", "probe_say", { run: { id: USER_RUN, agentName: "Operator" }, arguments: { text: "hi" } }],
    ]);
  });

  it("answers no call after release", () => {
    release!();
    release = null;
    expect(() => getProcessExtensionToolGateway()).toThrow("Extensions' tools are not available on this server.");
  });
});
