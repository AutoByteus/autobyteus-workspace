import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { VendorChatRemoval, vendorFoldersOf } from "../../../src/evaluation-instances/vendor-chat-removal.js";

/** Removing the chats of test runs from a home: the named ones go, every other chat of the user stays. */

const TEST_CHAT = "0199a7c2-1111-7abc-9def-000000000001";
const USER_CHAT = "0199a7c2-2222-7abc-9def-000000000002";

let home: string;
beforeEach(() => { home = fs.mkdtempSync(path.join(os.tmpdir(), "evaluation-chats-test-")); });
afterEach(() => fs.rmSync(home, { recursive: true, force: true }));

const file = (relative: string): string => {
  const target = path.join(home, relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, "x");
  return relative;
};
const left = (relative: string[]): string[] => relative.filter((each) => fs.existsSync(path.join(home, each)));
const noCodex = { beginAcquire: () => { throw new Error("Codex is not asked for this."); } } as never;

describe("where each runtime keeps chats", () => {
  it("follows the instance's environment, and Antigravity's own home", () => {
    expect(vendorFoldersOf({ HOME: "/home/u" }, "/home/u")).toEqual({
      claude_agent_sdk: "/home/u/.claude", codex_app_server: "/home/u/.codex",
      antigravity_cli: "/home/u/.gemini/antigravity-cli", grok_build: "/home/u/.grok",
    });
    expect(vendorFoldersOf({ HOME: "/home/u", CLAUDE_CONFIG_DIR: "/a/claude", CODEX_HOME: "/a/codex", GROK_HOME: "/a/grok" }, "/a/agy"))
      .toEqual({
        claude_agent_sdk: "/a/claude", codex_app_server: "/a/codex",
        antigravity_cli: "/a/agy/.gemini/antigravity-cli", grok_build: "/a/grok",
      });
  });
});

describe("removing the chats of test runs", () => {
  const places = (id: string) => [
    `.claude/projects/-work-project/${id}.jsonl`,
    `.claude/session-env/${id}/env`,
    `.gemini/antigravity-cli/conversations/${id}.db`,
    `.gemini/antigravity-cli/brain/${id}/notes.md`,
    `.gemini/antigravity-cli/presence/${id}.json`,
    `.grok/sessions/%2Fwork%2Fproject/${id}/chat.jsonl`,
    `.grok/agent-host/sessions/${id}.json`,
    `.grok/agent-host/session-writers/${id}.lock`,
    `.grok/agent-host/session-leases/${id}.lease`,
    `.grok/agent-host/projects/project/agent-transcripts/${id}.jsonl`,
  ];
  const chats = (id: string) => ["claude_agent_sdk", "antigravity_cli", "grok_build"].map((runtimeKind) => ({ runtimeKind, chatId: id }));
  const folders = () => vendorFoldersOf({ HOME: home }, home);

  it("removes every entry of the named chats and no other", async () => {
    const mine = places(TEST_CHAT).map(file);
    const users = places(USER_CHAT).map(file);
    const settings = file(".claude/settings.json");

    await new VendorChatRemoval(noCodex).remove("ei_1", chats(TEST_CHAT), folders());

    expect(left(mine)).toEqual([]);
    expect(left(users)).toEqual(users);
    expect(left([settings])).toEqual([settings]);
  });

  const history = (folder: string) => path.join(home, ".grok/sessions", folder, "prompt_history.jsonl");
  const prompt = (sessionId: string, text: string) => JSON.stringify({ session_id: sessionId, prompt: text, is_bash: false });

  it("takes the test chats' prompts out of Grok's per-folder history and keeps every other line", async () => {
    const shared = file(".grok/sessions/work/prompt_history.jsonl");
    const testOnly = file(`.grok/sessions/test-folder/${TEST_CHAT}/chat.jsonl`);
    file(".grok/sessions/test-folder/prompt_history.jsonl");
    const users = `${prompt(USER_CHAT, "mine")}\nnot json\n${prompt(USER_CHAT, `about ${TEST_CHAT}`)}\n`;
    fs.writeFileSync(path.join(home, shared), `${prompt(TEST_CHAT, "a test order")}\n${users}`, { mode: 0o600 });
    fs.chmodSync(path.join(home, shared), 0o600);
    fs.writeFileSync(history("test-folder"), `${prompt(TEST_CHAT, "a test order")}\n`);

    await new VendorChatRemoval(noCodex).remove("ei_1", chats(TEST_CHAT), folders());

    expect(fs.readFileSync(history("work"), "utf8")).toBe(users);
    expect(fs.statSync(history("work")).mode & 0o777).toBe(0o600);
    expect(fs.readdirSync(path.join(home, ".grok/sessions/work"))).toEqual(["prompt_history.jsonl"]);
    expect(fs.existsSync(path.join(home, ".grok/sessions/test-folder"))).toBe(false);
    expect(left([testOnly])).toEqual([]);
  });

  it("removes a chat only at its own runtime", async () => {
    const claude = file(`.claude/projects/p/${TEST_CHAT}.jsonl`);
    const grok = file(`.grok/sessions/p/${TEST_CHAT}/chat.jsonl`);
    await new VendorChatRemoval(noCodex).remove("ei_1", [{ runtimeKind: "claude_agent_sdk", chatId: TEST_CHAT }], folders());
    expect(left([claude, grok])).toEqual([grok]);
  });

  it("takes only a complete ID, so a short or odd one can't match the user's chats", async () => {
    const users = places(USER_CHAT).map(file);
    for (const chatId of ["", "0199a7c2", "../../..", `${USER_CHAT}/..`, "conversation id with spaces in it"]) {
      await new VendorChatRemoval(noCodex).remove("ei_1", chats(chatId), folders());
    }
    expect(left(users)).toEqual(users);
  });

  it("has Codex delete its own chats, as an account of its own on the folder the chats are in", async () => {
    const asked: unknown[] = [];
    const codex = {
      beginAcquire: (cwd: string, account: { accountId: string; build: (base: NodeJS.ProcessEnv) => NodeJS.ProcessEnv }) => {
        asked.push({ cwd, accountId: account.accountId, codexHome: account.build({ PATH: "/usr/bin" }).CODEX_HOME });
        return {
          acquire: async () => ({
            request: async (method: string, params: unknown) => {
              asked.push({ method, params });
              if ((params as { threadId: string }).threadId === TEST_CHAT) throw new Error("no such thread");
              return {};
            },
          }),
          release: async () => { asked.push("released"); },
        };
      },
    } as never;

    await new VendorChatRemoval(codex).remove("ei_1", [
      { runtimeKind: "codex_app_server", chatId: TEST_CHAT },
      { runtimeKind: "codex_app_server", chatId: USER_CHAT },
      { runtimeKind: "codex_app_server", chatId: USER_CHAT },
    ], { codex_app_server: "/accounts/codex" });

    expect(asked).toEqual([
      { cwd: os.tmpdir(), accountId: "ei_1", codexHome: "/accounts/codex" },
      { method: "thread/delete", params: { threadId: TEST_CHAT } },
      { method: "thread/delete", params: { threadId: USER_CHAT } },
      "released",
    ]);
  });

  it("goes on with the other runtimes when one can't remove its chats", async () => {
    const claude = file(`.claude/projects/p/${TEST_CHAT}.jsonl`);
    await new VendorChatRemoval(noCodex).remove("ei_1", [
      { runtimeKind: "codex_app_server", chatId: TEST_CHAT }, { runtimeKind: "claude_agent_sdk", chatId: TEST_CHAT },
    ], { codex_app_server: "/accounts/codex", ...folders(), claude_agent_sdk: path.join(home, ".claude") });
    expect(left([claude])).toEqual([]);
  });
});
