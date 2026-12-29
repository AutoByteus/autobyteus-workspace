import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { RuntimeKind } from "../runtime-management/runtime-kind-enum.js";
import type { CodexAppServerClientManager } from "../runtime-management/codex/client/codex-app-server-client-manager.js";

/**
 * Removes the chats that test runs left in the user's home (autobyteus-927). Claude, Codex, Antigravity and Grok keep a
 * chat there; the other runtimes keep it in the instance's own folder. Only chats named by a complete ID from the
 * instance's records are removed, and only in the folders where that runtime keeps chats.
 */

/** One chat of one test run, as the instance's records name it. */
export type VendorChat = Readonly<{ runtimeKind: string; chatId: string }>;
/** Per runtime the folder in which its chats are kept. */
export type VendorFolders = Readonly<Record<string, string>>;

/** Where each runtime keeps chats for a process with this environment; Antigravity's program has a home of its own. */
export const vendorFoldersOf = (env: NodeJS.ProcessEnv, antigravityHome: string): VendorFolders => {
  const home = env.HOME?.trim() || os.homedir();
  return {
    [RuntimeKind.CLAUDE_AGENT_SDK]: env.CLAUDE_CONFIG_DIR?.trim() || path.join(home, ".claude"),
    [RuntimeKind.CODEX_APP_SERVER]: env.CODEX_HOME?.trim() || path.join(home, ".codex"),
    [RuntimeKind.ANTIGRAVITY_CLI]: path.join(antigravityHome, ".gemini", "antigravity-cli"),
    [RuntimeKind.GROK_BUILD]: env.GROK_HOME?.trim() || path.join(home, ".grok"),
  };
};

/** The folders, relative to a runtime's own, whose entries carry a chat's ID in their name; `*` is every sub-folder. */
const CHAT_PLACES: Readonly<Record<string, readonly (readonly string[])[]>> = Object.freeze({
  [RuntimeKind.CLAUDE_AGENT_SDK]: [["projects", "*"], ["session-env"]],
  [RuntimeKind.ANTIGRAVITY_CLI]: [["conversations"], ["brain"], ["presence"]],
  [RuntimeKind.GROK_BUILD]: [
    ["sessions", "*"], ["agent-host", "sessions"], ["agent-host", "session-writers"], ["agent-host", "session-leases"],
    ["agent-host", "projects", "*", "agent-transcripts"],
  ],
});

/** A vendor's ID is long and plain; anything else could match entries of other chats and is left alone. */
const COMPLETE_CHAT_ID = /^[A-Za-z0-9_-]{20,}$/;

/** The chat a line of Grok's prompt history belongs to; `""` for a line that names none. */
const chatIdOf = (line: string): string => {
  try { return String((JSON.parse(line) as { session_id?: unknown }).session_id ?? ""); }
  catch { return ""; }
};

const entriesOf = (folder: string): fs.Dirent[] => {
  try { return fs.readdirSync(folder, { withFileTypes: true }); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
};

const foldersAt = (root: string, segments: readonly string[]): string[] => segments.reduce<string[]>(
  (folders, segment) => segment === "*"
    ? folders.flatMap((folder) => entriesOf(folder).filter((entry) => entry.isDirectory()).map((entry) => path.join(folder, entry.name)))
    : folders.map((folder) => path.join(folder, segment)),
  [root],
);

export class VendorChatRemoval {
  constructor(private readonly codex: Pick<CodexAppServerClientManager, "beginAcquire">) {}

  /** A chat that cannot be removed is logged and left. */
  async remove(instanceId: string, chats: readonly VendorChat[], folders: VendorFolders): Promise<void> {
    for (const [runtimeKind, folder] of Object.entries(folders)) {
      const ids = [...new Set(chats.filter((chat) => chat.runtimeKind === runtimeKind).map((chat) => chat.chatId))]
        .filter((id) => COMPLETE_CHAT_ID.test(id));
      if (!ids.length) continue;
      try {
        if (runtimeKind === RuntimeKind.CODEX_APP_SERVER) await this.removeCodexChats(instanceId, ids, folder);
        else this.removeEntries(ids, folder, CHAT_PLACES[runtimeKind] ?? []);
        if (runtimeKind === RuntimeKind.GROK_BUILD) this.removeGrokPrompts(instanceId, ids, folder);
      } catch (error) {
        console.warn("EVALUATION_INSTANCE_CHATS_LEFT", { instanceId, runtimeKind, chats: ids.length, reason: String(error) });
      }
    }
  }

  private removeEntries(ids: readonly string[], root: string, places: readonly (readonly string[])[]): void {
    for (const folder of places.flatMap((segments) => foldersAt(root, segments))) {
      for (const entry of entriesOf(folder)) {
        if (ids.some((id) => entry.name.includes(id))) fs.rmSync(path.join(folder, entry.name), { recursive: true, force: true });
      }
    }
  }

  /**
   * Grok also lists the prompts of all chats of one working folder in one file there. Only the lines of the test chats
   * are taken out; the file and its folder go only when nothing else is in them.
   */
  private removeGrokPrompts(instanceId: string, ids: readonly string[], grokHome: string): void {
    for (const folder of foldersAt(grokHome, ["sessions", "*"])) {
      const history = path.join(folder, "prompt_history.jsonl");
      if (!fs.existsSync(history)) continue;
      const lines = fs.readFileSync(history, "utf8").split("\n");
      const kept = lines.filter((line) => !ids.includes(chatIdOf(line)));
      if (kept.length === lines.length) continue;
      if (kept.some((line) => line.trim())) {
        const written = `${history}.${instanceId}`;
        fs.writeFileSync(written, kept.join("\n"), { mode: fs.statSync(history).mode });
        fs.renameSync(written, history);
      } else {
        fs.rmSync(history);
        if (!entriesOf(folder).length) fs.rmdirSync(folder);
      }
    }
  }

  /** Codex deletes its own chats. The app-server gets an account entry of its own, so no running client is joined. */
  private async removeCodexChats(instanceId: string, ids: readonly string[], codexHome: string): Promise<void> {
    const lease = this.codex.beginAcquire(os.tmpdir(), {
      runtimeKind: RuntimeKind.CODEX_APP_SERVER, accountId: instanceId, signInRevision: 0,
      build: (base) => ({ ...base, CODEX_HOME: codexHome }),
    });
    try {
      const client = await lease.acquire();
      for (const threadId of ids) {
        await client.request("thread/delete", { threadId }).catch((error: unknown) => {
          console.warn("EVALUATION_INSTANCE_CHATS_LEFT", {
            instanceId, runtimeKind: RuntimeKind.CODEX_APP_SERVER, chats: 1, reason: String(error),
          });
        });
      }
    } finally {
      await lease.release();
    }
  }
}
