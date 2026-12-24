/**
 * Who may reach the user's desktop, as the Studio composes it (autobyteus-60, REQ-005, AC-005): the desktop tools go
 * through `composeDesktopControl` to the real application run lookup store, so a run an application's binding owns is
 * refused before any extension is asked, and every other run is passed to the provider of the role with its agent's
 * name, read from the live run's definition. Only the process's run manager and the extension manager are stand-ins.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentRunManager } from "../../../src/agent-execution/services/agent-run-manager.js";
import { DESKTOP_CONTROL_TOOL_MANIFESTS, desktopControlToolError } from "../../../src/agent-tools/desktop-control/desktop-control-tool-manifest.js";
import { ApplicationRunLookupStore } from "../../../src/application-orchestration/stores/application-run-lookup-store.js";
import { composeDesktopControl } from "../../../src/compositions/desktop-control-composition.js";
import { getProcessDesktopControl } from "../../../src/desktop-control/desktop-control-process-binding.js";
import { createTestApplicationStorage } from "../../helpers/application-storage-composition.js";

const APP = "bundle-app__pkg__lead-radar";
const APP_RUN = "lead_radar_run_1";
const USER_RUN = "user_run_1";

const tool = (name: string) => DESKTOP_CONTROL_TOOL_MANIFESTS.find((manifest) => manifest.name === name)!;
const refusalOf = async (call: Promise<unknown>) => call.then(
  () => { throw new Error("the call was not refused"); },
  (error) => desktopControlToolError(error).error,
);

describe("desktop control composition (autobyteus-60)", () => {
  let tempRoot: string;
  let release: (() => void) | null = null;
  const extensions = {
    enabledProvider: vi.fn(async () => "desktop-control"),
    callAction: vi.fn(async (_id: string, name: string) => (name === "view"
      ? { outcome: "done", picture: { path: "/node/pictures/one.png", width: 1280, height: 800 } }
      : { outcome: "done" })),
  };

  beforeEach(async () => {
    // One live run of the user's; the process's run manager is otherwise not set up here.
    vi.spyOn(AgentRunManager, "getInstance").mockReturnValue({
      getActiveRun: (runId: string) => (runId === USER_RUN ? { config: { agentDefinitionId: "operator" } } : null),
    } as never);
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "desktop-control-composition-"));
    extensions.enabledProvider.mockClear();
    extensions.callAction.mockClear();
    const storage = createTestApplicationStorage({
      appConfig: { getAppDataDir: () => tempRoot },
      applicationBundleService: { getApplicationById: vi.fn(async () => null) } as never,
    });
    const runLookup = new ApplicationRunLookupStore({ globalPlatformStateStore: storage.globalPlatformStateStore });
    runLookup.replaceBindingLookups(APP, "binding-1", [APP_RUN]);
    ({ release } = composeDesktopControl({
      extensions: extensions as never,
      runLookup,
      agentDefinitions: { getAgentDefinitionById: vi.fn(async (id: string) => (id === "operator" ? { name: "Computer Use Operator" } : null)) as never },
    }));
  });

  afterEach(async () => {
    release?.();
    release = null;
    vi.restoreAllMocks();
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  it("refuses an application's run on every tool, without asking any extension", async () => {
    const calls: Array<[string, Record<string, unknown>]> = [
      ["view_desktop", {}],
      ["click_on_desktop", { x: 1, y: 1 }],
      ["drag_on_desktop", { x: 1, y: 1, toX: 2, toY: 2 }],
      ["scroll_on_desktop", { x: 1, y: 1, direction: "up" }],
      ["type_on_desktop", { text: "a" }],
      ["press_keys_on_desktop", { keys: "enter" }],
    ];
    expect(calls.map(([name]) => name).sort()).toEqual(DESKTOP_CONTROL_TOOL_MANIFESTS.map((manifest) => manifest.name).sort());
    for (const [name, args] of calls) {
      expect(await refusalOf(tool(name).execute(args, APP_RUN)), name).toMatchObject({ code: "DESKTOP_CONTROL_NOT_FOR_APPLICATIONS" });
    }
    expect(extensions.enabledProvider).not.toHaveBeenCalled();
    expect(extensions.callAction).not.toHaveBeenCalled();
  });

  it("passes another run to the role's provider with its id and agent name, and answers no tool call after release", async () => {
    await expect(tool("view_desktop").execute({}, USER_RUN)).resolves.toEqual({ path: "/node/pictures/one.png", width: 1280, height: 800 });
    await expect(tool("press_keys_on_desktop").execute({ keys: "enter" }, USER_RUN)).resolves.toEqual({ done: true });
    expect(extensions.enabledProvider).toHaveBeenCalledWith("desktop-control");
    expect(extensions.callAction.mock.calls.map(([id, name, input]) => [id, name, (input as unknown as { json: { run: unknown } }).json.run])).toEqual([
      ["desktop-control", "view", { id: USER_RUN, agentName: "Computer Use Operator" }],
      ["desktop-control", "act", { id: USER_RUN, agentName: "Computer Use Operator" }],
    ]);

    release!();
    release = null;
    expect(() => getProcessDesktopControl()).toThrow("Desktop Control is not available on this server.");
  });
});
