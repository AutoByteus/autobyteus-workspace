/**
 * autobyteus-60 DS-001, core's part: who may ask for the user's desktop, what the extension with the role
 * `desktop-control` is sent, how its answer is read, and how the composition names the asking agent.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentRunManager } from "../../../src/agent-execution/services/agent-run-manager.js";
import { composeDesktopControl } from "../../../src/compositions/desktop-control-composition.js";
import { DesktopControl } from "../../../src/desktop-control/desktop-control.js";
import { getProcessDesktopControl } from "../../../src/desktop-control/desktop-control-process-binding.js";
import { ExtensionError } from "../../../src/extensions/domain/extension-error.js";

const PICTURE = { path: "/data/extensions/desktop-control/data/pictures/a.png", width: 1280, height: 800 };

const desktop = (options: { answer?: unknown; error?: Error; provider?: string | null; application?: boolean } = {}) => {
  const extensions = {
    enabledProvider: vi.fn(async () => (options.provider === undefined ? "desktop-control" : options.provider)),
    callAction: vi.fn(async () => {
      if (options.error) throw options.error;
      return options.answer ?? { outcome: "done", picture: PICTURE };
    }),
  };
  const control = new DesktopControl({
    extensions,
    isApplicationRun: () => options.application === true,
    agentNameOf: async () => "Computer Use Operator",
  });
  return { control, extensions };
};

afterEach(() => { vi.restoreAllMocks(); });

describe("DesktopControl", () => {
  it("asks the provider of `desktop-control` for a picture, naming the run and its agent", async () => {
    const { control, extensions } = desktop();
    await expect(control.view("run-1")).resolves.toEqual(PICTURE);
    expect(extensions.enabledProvider).toHaveBeenCalledWith("desktop-control");
    expect(extensions.callAction).toHaveBeenCalledWith("desktop-control", "view",
      { json: { run: { id: "run-1", agentName: "Computer Use Operator" } }, bytes: null });
  });

  it("sends one action", async () => {
    const { control, extensions } = desktop({ answer: { outcome: "done" } });
    await control.act("run-1", { type: "keys", keys: "ctrl+l" });
    expect(extensions.callAction).toHaveBeenCalledWith("desktop-control", "act",
      { json: { run: { id: "run-1", agentName: "Computer Use Operator" }, action: { type: "keys", keys: "ctrl+l" } }, bytes: null });
  });

  it("AC-005: refuses an application's run before it looks for the extension", async () => {
    const { control, extensions } = desktop({ application: true });
    await expect(control.view("run-1")).rejects.toMatchObject({ code: "DESKTOP_CONTROL_NOT_FOR_APPLICATIONS" });
    expect(extensions.enabledProvider).not.toHaveBeenCalled();
    expect(extensions.callAction).not.toHaveBeenCalled();
  });

  it("says where to turn it on when no extension that is on provides the role, or it stopped being on", async () => {
    await expect(desktop({ provider: null }).control.view("run-1")).rejects.toMatchObject({
      code: "DESKTOP_CONTROL_UNAVAILABLE", message: expect.stringContaining("Settings → Extensions"),
    });
    for (const code of ["EXTENSION_BUSY", "EXTENSION_OFF", "EXTENSION_NOT_INSTALLED"] as const) {
      await expect(desktop({ error: new ExtensionError(code, "gone") }).control.view("run-1"))
        .rejects.toMatchObject({ code: "DESKTOP_CONTROL_UNAVAILABLE" });
    }
  });

  it("passes the extension's refusal on with its reason and message, uninterpreted", async () => {
    const answer = { outcome: "refused", reason: "a_reason_core_does_not_know", message: "Ask the user to press Resume." };
    await expect(desktop({ answer }).control.act("run-1", { type: "keys", keys: "enter" })).rejects.toMatchObject({
      code: "DESKTOP_CONTROL_REFUSED", reason: "a_reason_core_does_not_know", message: "Ask the user to press Resume.",
    });
  });

  it("reports a failed action with the extension's message", async () => {
    await expect(desktop({ error: new ExtensionError("ACTION_FAILED", "no picture arrived") }).control.view("run-1"))
      .rejects.toMatchObject({ code: "DESKTOP_CONTROL_FAILED", message: "no picture arrived", reason: null });
  });

  it.each([
    ["nothing", null],
    ["an unknown outcome", { outcome: "ok" }],
    ["a refusal without a reason", { outcome: "refused", message: "no" }],
    ["a refusal without a message", { outcome: "refused", reason: "stopped", message: "" }],
    ["no picture", { outcome: "done" }],
    ["a relative path", { outcome: "done", picture: { ...PICTURE, path: "pictures/a.png" } }],
    ["no size", { outcome: "done", picture: { path: PICTURE.path, width: 0, height: 800 } }],
  ])("does not read %s as a picture", async (_name, answer) => {
    const extensions = { enabledProvider: async () => "desktop-control", callAction: async () => answer };
    const control = new DesktopControl({ extensions, isApplicationRun: () => false, agentNameOf: async () => null });
    await expect(control.view("run-1")).rejects.toMatchObject({
      code: "DESKTOP_CONTROL_FAILED", message: "Desktop Control answered in a form this node does not read.",
    });
  });
});

describe("composeDesktopControl", () => {
  const compose = (definition: () => Promise<{ name: string } | null>, liveRun: boolean) => {
    vi.spyOn(AgentRunManager, "getInstance").mockReturnValue({
      getActiveRun: (runId: string) => (liveRun ? { config: { agentDefinitionId: `definition-of-${runId}` } } : null),
    } as never);
    const sent: unknown[] = [];
    const agentDefinitions = { getAgentDefinitionById: vi.fn(definition) };
    const composed = composeDesktopControl({
      extensions: { enabledProvider: async () => "desktop-control", callAction: async (_id, _name, input) => {
        sent.push(input.json);
        return { outcome: "done" };
      } },
      runLookup: { getLookupByRunId: (runId: string) => (runId === "application-run" ? ({ applicationId: "app" } as never) : null) },
      agentDefinitions: agentDefinitions as never,
    });
    return { composed, sent, agentDefinitions };
  };
  const enter = { type: "keys", keys: "enter" } as const;

  it("binds the process's desktop control, naming a live run's agent from its definition, and releases it", async () => {
    const { composed, sent, agentDefinitions } = compose(async () => ({ name: "Computer Use Operator" }), true);
    await getProcessDesktopControl().act("run-1", enter);
    expect(agentDefinitions.getAgentDefinitionById).toHaveBeenCalledWith("definition-of-run-1");
    expect(sent).toEqual([{ run: { id: "run-1", agentName: "Computer Use Operator" }, action: enter }]);
    await expect(getProcessDesktopControl().act("application-run", enter))
      .rejects.toMatchObject({ code: "DESKTOP_CONTROL_NOT_FOR_APPLICATIONS" });
    composed.release();
    expect(() => getProcessDesktopControl()).toThrow("Desktop Control is not available on this server.");
  });

  it("sends a null name when the definition cannot be read, or the run is not live", async () => {
    for (const [definition, liveRun] of [[async () => { throw new Error("unreadable"); }, true], [async () => null, false]] as const) {
      const { composed, sent } = compose(definition, liveRun);
      await getProcessDesktopControl().act("run-1", enter);
      expect(sent).toEqual([{ run: { id: "run-1", agentName: null }, action: enter }]);
      composed.release();
    }
  });
});
