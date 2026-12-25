/**
 * autobyteus-60: the six desktop tools, their argument shapes and limits, and their two entry forms (native tool and
 * Agent Tools MCP) with the one error shape.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ClickOnDesktopTool, registerDesktopControlTools, ViewDesktopTool,
} from "../../../../src/agent-tools/desktop-control/desktop-control-native-tools.js";
import { DESKTOP_CONTROL_TOOL_MANIFESTS } from "../../../../src/agent-tools/desktop-control/desktop-control-tool-manifest.js";
import { DesktopControlToolsMcpAdapterProvider } from "../../../../src/agent-tools/mcp/providers/desktop-control-tools-mcp-adapter-provider.js";
import { DesktopControlError } from "../../../../src/desktop-control/desktop-control-contract.js";
import type { DesktopControl } from "../../../../src/desktop-control/desktop-control.js";
import { bindProcessDesktopControl } from "../../../../src/desktop-control/desktop-control-process-binding.js";

const PICTURE = { path: "/data/pictures/a.png", width: 1280, height: 800 };

const bind = () => {
  const desktopControl = { view: vi.fn(async () => PICTURE), act: vi.fn(async () => undefined) };
  bindProcessDesktopControl(desktopControl as unknown as DesktopControl);
  return desktopControl;
};

const manifest = (name: string) => DESKTOP_CONTROL_TOOL_MANIFESTS.find((candidate) => candidate.name === name)!;
const run = (name: string, args: unknown, runId: string | null = "run-1") => manifest(name).execute(args, runId);

afterEach(() => bindProcessDesktopControl(null));

describe("the desktop tools", () => {
  it("are six, with the names an agent definition lists", () => {
    expect(DESKTOP_CONTROL_TOOL_MANIFESTS.map((each) => each.name)).toEqual([
      "view_desktop", "click_on_desktop", "drag_on_desktop", "scroll_on_desktop", "type_on_desktop", "press_keys_on_desktop",
    ]);
    expect(() => registerDesktopControlTools()).not.toThrow();
  });

  it("view_desktop answers the picture; the others answer done and send their one action, with defaults", async () => {
    const desktopControl = bind();
    await expect(run("view_desktop", {})).resolves.toEqual(PICTURE);
    expect(desktopControl.view).toHaveBeenCalledWith("run-1");

    const cases: Array<[string, unknown, unknown]> = [
      ["click_on_desktop", { x: 5, y: 6 }, { type: "click", x: 5, y: 6, button: "left", count: 1 }],
      ["click_on_desktop", { x: 0, y: 0, button: "right", count: 2 }, { type: "click", x: 0, y: 0, button: "right", count: 2 }],
      ["drag_on_desktop", { x: 1, y: 2, toX: 3, toY: 4 }, { type: "drag", x: 1, y: 2, toX: 3, toY: 4 }],
      ["scroll_on_desktop", { x: 1, y: 2, direction: "down" }, { type: "scroll", x: 1, y: 2, direction: "down", steps: 3 }],
      ["scroll_on_desktop", { x: 1, y: 2, direction: "up", steps: 20 }, { type: "scroll", x: 1, y: 2, direction: "up", steps: 20 }],
      ["type_on_desktop", { text: "äöü ß € 你好\n" }, { type: "type", text: "äöü ß € 你好\n", terminal: false }],
      ["type_on_desktop", { text: "ls", terminal: true }, { type: "type", text: "ls", terminal: true }],
      ["press_keys_on_desktop", { keys: " ctrl+l " }, { type: "keys", keys: "ctrl+l" }],
    ];
    for (const [name, args, action] of cases) {
      desktopControl.act.mockClear();
      await expect(run(name, args)).resolves.toEqual({ done: true });
      expect(desktopControl.act).toHaveBeenCalledWith("run-1", action);
    }
  });

  it.each([
    ["view_desktop", { x: 1 }, "Unsupported argument 'x'."],
    ["click_on_desktop", { y: 1 }, "x must be a whole number of at least 0."],
    ["click_on_desktop", { x: 1.5, y: 1 }, "x must be a whole number of at least 0."],
    ["click_on_desktop", { x: 1, y: -1 }, "y must be a whole number of at least 0."],
    ["click_on_desktop", { x: 1, y: 1, button: "back" }, "button must be one of left, right, middle."],
    ["click_on_desktop", { x: 1, y: 1, count: 4 }, "count must be a whole number from 1 to 3."],
    ["drag_on_desktop", { x: 1, y: 1, toX: 2 }, "toY must be a whole number of at least 0."],
    ["scroll_on_desktop", { x: 1, y: 1 }, "direction must be one of up, down, left, right."],
    ["scroll_on_desktop", { x: 1, y: 1, direction: "up", steps: 21 }, "steps must be a whole number from 1 to 20."],
    ["type_on_desktop", { text: "" }, "text must be 1 to 10000 characters."],
    ["type_on_desktop", { text: "a".repeat(10_001) }, "text must be 1 to 10000 characters."],
    ["type_on_desktop", { text: "a", terminal: "yes" }, "terminal must be true or false."],
    ["press_keys_on_desktop", { keys: "  " }, "keys must be key names joined by \"+\", for example ctrl+l."],
    ["press_keys_on_desktop", { key: "enter" }, "Unsupported argument 'key'."],
  ])("%s refuses %j before anything is asked", async (name, args, message) => {
    const desktopControl = bind();
    await expect(run(name, args)).rejects.toMatchObject({ code: "DESKTOP_CONTROL_ARGUMENT_INVALID", message });
    expect(desktopControl.act).not.toHaveBeenCalled();
    expect(desktopControl.view).not.toHaveBeenCalled();
  });

  it("need the calling run", async () => {
    bind();
    await expect(run("view_desktop", {}, null)).rejects.toMatchObject({ code: "DESKTOP_CONTROL_ARGUMENT_INVALID" });
  });
});

describe("the native desktop tools", () => {
  it("coerce a text-format call's numbers before checking them", async () => {
    const desktopControl = bind();
    const answer = await new ClickOnDesktopTool().execute({ agentId: "run-7" }, { x: "12", y: "34", count: "2" });
    expect(JSON.parse(answer)).toEqual({ done: true });
    expect(desktopControl.act).toHaveBeenCalledWith("run-7", { type: "click", x: 12, y: 34, button: "left", count: 2 });
  });

  it("throw the refusal as the tool's error, with its code, reason and message", async () => {
    const desktopControl = bind();
    desktopControl.view.mockRejectedValue(new DesktopControlError("DESKTOP_CONTROL_REFUSED", "The screen is locked.", "locked"));
    const failure = await new ViewDesktopTool().execute({ agentId: "run-7" }, {}).then(() => null, (error: Error) => error);
    expect(JSON.parse(failure!.message)).toEqual({ error: { code: "DESKTOP_CONTROL_REFUSED", reason: "locked", message: "The screen is locked." } });
  });
});

describe("the desktop tools over Agent Tools MCP", () => {
  const call = (name: string, rawArguments: unknown) => {
    const adapter = new DesktopControlToolsMcpAdapterProvider().getAdapters().find((each) => each.definition.name === name)!;
    return adapter.execute({ session: { owner: { runId: "run-9" } }, rawArguments } as never);
  };

  it("offer all six, and answer for the session's run", async () => {
    const desktopControl = bind();
    expect(new DesktopControlToolsMcpAdapterProvider().getAdapters().map((each) => each.definition.name))
      .toEqual(DESKTOP_CONTROL_TOOL_MANIFESTS.map((each) => each.name));
    await expect(call("view_desktop", {})).resolves.toMatchObject({ result: { structuredContent: PICTURE } });
    expect(desktopControl.view).toHaveBeenCalledWith("run-9");
  });

  it("mark a refusal as an error result, and say when no desktop control is bound", async () => {
    await expect(call("view_desktop", {})).resolves.toMatchObject({ result: {
      isError: true,
      structuredContent: { error: { code: "DESKTOP_CONTROL_FAILED", message: "Desktop Control is not available on this server." } },
    } });
  });
});
