import { describe, expect, it } from "vitest";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { RecordBuilder, entryLines, render } from "../../journal-record-fixtures.js";

/** Entry lines of one call and its result, times and links removed. */
const lines = (name: string, args: Record<string, unknown>, result: unknown, error: string | null = null, runtime: RuntimeKind | null = RuntimeKind.CODEX_APP_SERVER) =>
  entryLines(render(runtime, new RecordBuilder().tool(name, args, result, error)).markdown)
    .map((line) => line.replace(/^\[\d\d:\d\d:\d\d\] /, "").replace(/ \[↗\]\([^)]*\)$/, ""));
const I = " ".repeat(11);
const ACCEPTED = JSON.stringify({ accepted: true, code: "DELIVERED", message: "Message delivered." });
const REFUSED = JSON.stringify({ accepted: false, code: "TARGET_NOT_FOUND", message: "No agent matches that recipient." });

describe("messages (AC-001, AC-004)", () => {
  it("names the recipient as the call gave it: address, name, run, team run", () => {
    expect(lines("send_message_to", { recipient_address: "/reviewer", message_type: "task_result", content: "done", reference_files: ["/a.ts", "/b.ts"] }, ACCEPTED))
      .toEqual(["Message to /reviewer (task_result) → delivered", `${I}done`, `${I}Files: /a.ts, /b.ts`]);
    expect(lines("send_message_to", { recipient_name: "reviewer", content: "x" }, ACCEPTED)[0]).toBe("Message to reviewer → delivered");
    expect(lines("send_message_to", { target_agent_run_id: "run_9", content: "x" }, ACCEPTED)[0]).toBe("Message to run run_9 → delivered");
    expect(lines("delegate_task", { target_team_run_id: "team_1", task_id: "t-1" }, "{}")[0]).toBe("Delegate task t-1 to team run team_1 → ok");
    expect(lines("send_message_to", { content: "x" }, ACCEPTED)[0]).toBe("Message to (recipient not recorded) → delivered");
  });

  it("a refused message is a failure with the platform's own words, not ok", () => {
    expect(lines("send_message_to", { recipient_address: "/nobody", content: "hello" }, REFUSED))
      .toEqual(["Message to /nobody → failed: No agent matches that recipient.", `${I}hello`]);
  });

  it("a refusal that arrives as the call's error (Antigravity) gives the same words; other errors keep their text", () => {
    expect(lines("send_message_to", { content: "x" }, null, REFUSED)[0])
      .toBe("Message to (recipient not recorded) → failed: No agent matches that recipient.");
    expect(lines("send_message_to", { recipient_address: "/a", content: "x" }, null, "network down")[0]).toBe("Message to /a → failed: network down");
  });

  it("a result that says nothing about acceptance is ok; no result is said so", () => {
    expect(lines("send_message_to", { recipient_address: "/a", content: "x" }, "sent")[0]).toBe("Message to /a → ok");
    const builder = new RecordBuilder();
    const out = entryLines(render(RuntimeKind.CODEX_APP_SERVER, [builder.call("send_message_to", { recipient_address: "/a", content: "x" })]).markdown);
    expect(out[0]).toContain("Message to /a → no result in this file");
  });

  it("shows a long message as far as the argument limit and links to the call", () => {
    const text = Array.from({ length: 60 }, (_v, index) => `line ${index + 1}`).join("\n");
    const out = entryLines(render(RuntimeKind.CODEX_APP_SERVER, new RecordBuilder().tool("send_message_to", { recipient_address: "/a", content: text }, ACCEPTED)).markdown);
    expect(out).toContain(`${I}line 40`);
    expect(out.join("\n")).not.toContain("line 41\n");
    expect(out.join("\n")).toMatch(/\[raw#rt_001\]\(\.\.\/raw_traces_active\.jsonl#rt_001\)/);
  });

  it("a description-only delegation shows the description; handoff rules show the rules", () => {
    expect(lines("delegate_task", { recipient_address: "/dev", description: "Fix the bug\nsee a.ts" }, "{}"))
      .toEqual(["Delegate task to /dev → ok", `${I}Fix the bug`, `${I}see a.ts`]);
    expect(lines("get_handoff_rules", {}, "[]")).toEqual(["Check handoff rules → ok", `${I}[]`]);
  });

  it("a start held at the delegation card is ok, waiting for a runtime choice on its node (autobyteus-771 UC-007)", () => {
    const pending = JSON.stringify({ delegated: false, pending_start_id: "ps_1", node: "docker", message: "waiting for the person" });
    expect(lines("delegate_task", { recipient_address: "/reviewer", node: "docker", description: "Review" }, pending)[0])
      .toBe("Delegate task to /reviewer → ok (waiting for a runtime choice on node docker)");
  });
});

describe("computers (autobyteus-910)", () => {
  it("names a computer that stays when it is made, and the computer a stop means, by ID or name", () => {
    expect(lines("create_computer", { name: "Marketing computer" }, "{}")[0]).toBe('Create computer "Marketing computer" → ok');
    expect(lines("create_computer", { sharedFolders: [] }, "{}")[0]).toBe("Create computer → ok");
    expect(lines("stop_computer", { computerId: "cmp_1" }, "{}")[0]).toBe("Stop computer cmp_1 → ok");
    expect(lines("stop_computer", { computerName: "Marketing computer" }, "{}")[0]).toBe("Stop computer Marketing computer → ok");
  });
});

describe("desktop (autobyteus-60)", () => {
  it("says what was done on the screen and where", () => {
    expect(lines("view_desktop", {}, "{}")[0]).toBe("Look at desktop → ok");
    expect(lines("click_on_desktop", { x: 12, y: 34 }, "{}")[0]).toBe("Click on desktop at 12,34 → ok");
    expect(lines("click_on_desktop", { x: "12", y: "34", button: "right", count: 2 }, "{}")[0]).toBe("Click on desktop at 12,34 (right, double) → ok");
    expect(lines("drag_on_desktop", { x: 1, y: 2, toX: 3, toY: 4 }, "{}")[0]).toBe("Drag on desktop from 1,2 to 3,4 → ok");
    expect(lines("scroll_on_desktop", { x: 1, y: 2, direction: "down", steps: 5 }, "{}")[0]).toBe("Scroll desktop down 5 at 1,2 → ok");
    expect(lines("press_keys_on_desktop", { keys: "ctrl+l" }, "{}")[0]).toBe("Press on desktop: ctrl+l → ok");
  });

  it("shows typed text only as a character count, also when the call failed", () => {
    const refusal = JSON.stringify({ error: { code: "DESKTOP_CONTROL_REFUSED", reason: "locked", message: "The screen is locked." } });
    for (const out of [lines("type_on_desktop", { text: "private words" }, "{}"), lines("type_on_desktop", { text: "private words" }, null, refusal)]) {
      expect(out[0]).toContain("Type on desktop: 13 characters → ");
      expect(out.join("\n")).not.toContain("private words");
    }
  });
});

describe("project board (AC-001, AC-005)", () => {
  it("current tools", () => {
    expect(lines("create_task", { project_id: "p", title: "T1", description: "Body\nmore" }, "{}")).toEqual(["Create project task: T1 → ok", `${I}Body`, `${I}more`]);
    expect(lines("create_task", { project_id: "p", description: "Only a description" }, "{}")[0]).toBe("Create project task: Only a description → ok");
    expect(lines("update_task", { task_id: "p-1", status: "DONE", title: "New" }, "{}")[0]).toBe("Update project task p-1: status DONE, title \"New\" → ok");
    expect(lines("update_task", { task_id: "p-1", add_comment: "looks fine" }, "{}")).toEqual(["Update project task p-1 → ok", `${I}Comment: looks fine`]);
    expect(lines("get_project_task", { project_id: "p", task_id: "p-1" }, "{\"a\":1}")).toEqual(["Read project task p-1 → ok", `${I}{"a":1}`]);
    expect(lines("list_project_tasks", {}, "[]")[0]).toBe("List project tasks → ok");
    expect(lines("list_project_tasks", { project_id: "p", status: "TODO" }, "[]")[0]).toBe("List project tasks (project p) → ok");
    expect(lines("search_project_tasks", { project_id: "p", query: "round" }, "[]")[0]).toBe("Search project tasks \"round\" → ok");
    expect(lines("create_project", { name: "Ship" }, "{}")).toEqual(["Create project: Ship → ok"]);
    expect(lines("update_project", { project_id: "p" }, "{}")).toEqual(["Update project p → ok"]);
    expect(lines("list_projects", {}, "[]")).toEqual(["List projects → ok", `${I}[]`]);
  });

  it("recorded-history names keep their lines", () => {
    expect(lines("create_or_update_task", { description: "First line\nsecond" }, "{}")).toEqual(["Create or update project task: First line → ok"]);
    expect(lines("create_or_update_project", { name: "Ship" }, "{}")).toEqual(["Create or update project: Ship → ok"]);
    expect(lines("manage_task", { Action: "update", TaskId: "p-7" }, "ok")).toEqual(["Project task: update p-7 → ok"]);
    expect(lines("manage_task", {}, "ok")).toEqual(["Project task: (not recorded) → ok"]);
  });

  it("a failure keeps its text", () => {
    expect(lines("update_task", { task_id: "p-1", status: "DONE" }, null, "TASK_NOT_FOUND")).toEqual(["Update project task p-1: status DONE → failed: TASK_NOT_FOUND"]);
  });
});

describe("browser, media, discovery (AC-001)", () => {
  it("browser", () => {
    expect(lines("open_tab", { url: "http://a" }, "{\"tab_id\":\"t\"}")).toEqual(["Browser: open http://a → ok", `${I}{"tab_id":"t"}`]);
    expect(lines("navigate_to", { tab_id: "t", url: "http://b" }, "{}")).toEqual(["Browser: go to http://b (tab t) → ok"]);
    expect(lines("navigate_to", { url: "http://b" }, "{}")).toEqual(["Browser: go to http://b (tab not recorded) → ok"]);
    expect(lines("close_tab", { tab_id: "t" }, "{}")).toEqual(["Browser: close tab t → ok"]);
    expect(lines("run_script", { tab_id: "t", javascript: "1+1" }, "2")).toEqual(["Browser: run script (tab t) → ok", `${I}1+1`, `${I}2`]);
    expect(lines("set_device_emulation", { tab_id: "t", mode: "mobile" }, "{}")).toEqual(["Browser: set device emulation mobile (tab t) → ok"]);
    expect(lines("dom_snapshot", { tab_id: "t" }, "- a")).toEqual(["Browser: page snapshot (tab t) → ok", `${I}- a`]);
  });

  it("media", () => {
    expect(lines("generate_image", { prompt: "a cat", output_file_path: "c.png" }, "{}")).toEqual(["Generate image: \"a cat\" → ok", `${I}File: c.png`]);
    expect(lines("edit_image", { prompt: "white", input_images: ["a", "b"], output_file_path: "c.png" }, "{}")[0]).toBe("Edit image: \"white\" (2 input images) → ok");
    expect(lines("generate_speech", { prompt: "Hello", output_file_path: "h.mp3" }, "{}")).toEqual(["Generate speech → ok", `${I}Hello`, `${I}File: h.mp3`]);
    expect(lines("generate_video", { prompt: "belt" }, "{}")).toEqual(["Generate video: \"belt\" → ok"]);
  });

  it("names delegated agent reads and each requested member change", () => {
    const target = { target_team_run_id: "team-123" };
    const result = JSON.stringify({ name: "Review" });
    expect(lines("get_agent_status", target, result)[0]).toBe("Get status of Review → ok");
    expect(lines("get_agent_runtime_model", target, result)[0]).toBe("Get runtime and model of Review → ok");
    expect(lines("update_agent_runtime_model", { ...target,
      runtime_model: { members: [{ name: "writer", runtime: "codex_app_server", model: "model" }] } }, "{}")[0])
      .toBe("Change writer to codex_app_server / model → ok");
  });

  it("discovery, memory search, artifacts, routing answer", () => {
    expect(lines("list_available_agents", {}, "[]")[0]).toBe("List available agents → ok");
    expect(lines("list_available_agent_runtimes", {}, "[]")[0]).toBe("List available agent runtimes → ok");
    expect(lines("search_memory", { query: "fees" }, "[]")).toEqual(["Search memory \"fees\" → ok", `${I}[]`]);
    expect(lines("publish_artifacts", { artifacts: [{ path: "/a.md" }, { path: "/b.md", description: "d" }] }, "{}")).toEqual(["Publish artifacts: /a.md, /b.md → ok"]);
    expect(lines("publish_artifacts", {}, "{}")[0]).toBe("Publish artifacts: (paths not recorded) → ok");
    expect(lines("submit_launch_choices", { requestId: "r", choices: [
      { address: "/a", runtime: "codex_app_server", model: "m1", taskKind: "build" }, { address: "/b", runtime: "autobyteus", model: "m2" }] }, "{}"))
      .toEqual(["Submit launch choices (2 agents) → ok", `${I}/a: codex_app_server / m1`, `${I}/b: autobyteus / m2`]);
    expect(lines("propose_runtime_and_model", { requestId: "r", choices: [
      { agent: "writer", runtime: "autobyteus", model: "m2", settings: {}, reason: "Available." }] }, "{}"))
      .toEqual(["Propose runtime and model (1 agent) → ok", `${I}writer: autobyteus / m2 — Available.`]);
    // autobyteus-646 C-7: the switch answer, with its reason.
    expect(lines("submit_runtime_switch", { requestId: "sw_1", runtime: "claude_agent_sdk", model: "opus", reason: "It worked before." }, "{}"))
      .toEqual(["Submit runtime switch: claude_agent_sdk / opus → ok", `${I}It worked before.`]);
  });
});

describe("the same line on every runtime and a user's own tool of the same name (AC-001, AC-006)", () => {
  it("every runtime and no runtime give one line for one platform call", () => {
    const results = [...Object.values(RuntimeKind), null].map((kind) =>
      lines("search_project_tasks", { project_id: "p", query: "q" }, "[]", null, kind));
    for (const result of results) expect(result).toEqual(results[0]);
  });

  it("a server-qualified tool with a platform tool's name is the user's tool", () => {
    expect(lines("acme.list_projects", {}, "x", null, RuntimeKind.CODEX_APP_SERVER)[0]).toBe("Tool: list_projects (via acme) → ok");
    expect(lines("mcp__acme__list_projects", {}, "x", null, RuntimeKind.ANTIGRAVITY_CLI)[0]).toBe("Tool: list_projects (via acme) → ok");
  });
});
