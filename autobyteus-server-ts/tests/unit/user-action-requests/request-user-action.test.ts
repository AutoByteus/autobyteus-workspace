import { RequestUserActionTool } from "../../../src/agent-tools/user-action/request-user-action-tool.js";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { UserActionRequests } from "../../../src/user-action-requests/user-action-requests.js";
import { requestUserAction } from "../../../src/agent-tools/user-action/request-user-action.js";
import { configureRequestUserAction } from "../../../src/agent-tools/user-action/request-user-action-binding.js";
import { RequestUserActionMcpAdapterProvider } from "../../../src/agent-tools/mcp/providers/request-user-action-mcp-adapter-provider.js";
import { liveAgentRun } from "./live-agent-run.js";

let dir: string, file: string, requests: UserActionRequests, release: () => void;
const name = "writer";
const questions = { action: "answer_questions", questions: [{ text: "When?" }] } as const;
const act = { action: "other", action_name: "Confirm", computer_id: "mine" } as const;
const ask = (args: unknown) => requestUserAction(args, name);
const live = () => {
  const agent = liveAgentRun(name);
  requests.runPublished(agent.run);
  return agent;
};
const read = async () => (await UserActionRequests.load(dir)).openRequestOf(name);

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "requests-"));
  file = path.join(dir, "user-action-requests", "open-requests.json");
  requests = await UserActionRequests.load(dir);
  release = configureRequestUserAction({ requests, computers: {
    listUsable: async ({runId}) => ({ computers: runId === name ? [{ computerId: "mine", temporary: true,
      name: null, kind: "plain", state: "running", folders: [] }] : [] }),
  } });
});
afterEach(async () => {
  release();
  vi.restoreAllMocks();
  await fs.rm(dir, { recursive: true, force: true });
});

it("persists one request, follows the run after release and closes on the next user message", async () => {
  await expect(ask(questions)).rejects.toThrow("user chat");
  const agent = live();
  const first = await ask(questions);
  expect(await read()).toEqual(questions);
  const next = await ask(act);
  expect(first.request_id).not.toBe(next.request_id);
  expect(requests.open()).toHaveLength(1);
  requests.runReleased(agent.run);
  expect(await read()).toEqual(act);
  await live().say(new AgentInputUserMessage("Done"));
  await vi.waitFor(async () => expect(await read()).toBeNull());
});

it("ignores an earlier queued message read after the question", async () => {
  const { run } = live();
  const listener = vi.spyOn(run, "subscribeToEvents");
  requests.runPublished(run);
  const send = listener.mock.calls[0]![0];
  vi.spyOn(run, "getInputStateSnapshot").mockReturnValue({ entries: [
    { state: "queued", sender_type: "user", message_id: "before" },
  ] } as never);
  await ask(questions);
  const row = (id: string) => send({ eventType: "USER_MESSAGE", payload: { message_id: id } } as never);
  row("before");
  await Promise.resolve();
  expect(requests.openRequestOf(name)).toEqual(questions);
  row("after");
  await vi.waitFor(async () => expect(await read()).toBeNull());
});

it("checks local files and computer access; refused calls leave the earlier request alone", async () => {
  live();
  await ask(act);
  const files = (path: string) => ({ action: "review_files", reference_files: [path] });
  await expect(ask(files(dir))).rejects.toThrow("reference_files[0]");
  await expect(ask(files(path.join(dir, "missing")))).rejects.toThrow("reference_files[0]");
  await expect(ask({ ...act, computer_id: "another" })).rejects.toThrow("computer_id");
  const [adapter] = new RequestUserActionMcpAdapterProvider().getAdapters();
  const result = await adapter!.execute({ session: { owner: { runId: name } } as never, rawArguments: { action: "other" } });
  expect(result.result).toMatchObject({ isError: true, structuredContent: { error: { code: "USER_ACTION_REQUEST_REFUSED" } } });
  expect(await read()).toEqual(act);
  const report = path.join(dir, "report.md");
  await fs.writeFile(report, "Report");
  await ask(files(report));
  expect(await read()).toEqual(files(report));
  requests.runDeleted({ rootSubjectKind: "agent", rootRunId: name });
  await vi.waitFor(async () => expect(await read()).toBeNull());
});

it("warns and skips only bad entries; a write failure cannot replace an open request", async () => {
  live();
  await ask(questions);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  await fs.writeFile(file, JSON.stringify({ requests: [null, {}, ...requests.open()] }));
  expect(await read()).toEqual(questions);
  expect(warn).toHaveBeenCalledTimes(2);
  await fs.writeFile(file, "{");
  expect(await read()).toBeNull();
  expect(await fs.readFile(file, "utf8")).toBe("{");
  await fs.unlink(file);
  await fs.mkdir(file);
  await expect(ask(act)).rejects.toThrow("stored");
  expect(requests.openRequestOf(name)).toEqual(questions);
});

it("takes the same array-as-text call through the native tool and refuses invalid input without replacing it", async () => {
  live();
  const native = new RequestUserActionTool();
  native.setAgentId(name);
  const result = await native.execute({}, { ...questions, questions: JSON.stringify(questions.questions) });
  expect(JSON.parse(result).request_id).toMatch(/^ua_[a-f0-9]{10}$/);
  await expect(native.execute({}, { action: "other", questions: [{ text: "Wrong action" }] }))
    .rejects.toThrow("USER_ACTION_REQUEST_REFUSED");
  expect(await read()).toEqual(questions);
});
