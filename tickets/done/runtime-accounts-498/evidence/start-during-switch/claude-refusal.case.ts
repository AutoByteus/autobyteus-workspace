import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { expect, it } from "vitest";
import { RuntimeAccounts, setRuntimeAccounts } from "../../src/runtime-management/runtime-accounts/runtime-accounts.js";
import { accountForConversation, recordConversationAccount } from "../../src/agent-execution/backends/shared/conversation-account.js";
import { ConversationOnAnotherAccountError } from "../../src/agent-execution/errors.js";
import { ClaudeSessionProcess } from "../../src/agent-execution/backends/claude/session/claude-session-process.js";
import { ClaudeProviderSessionLifecycle } from "../../src/agent-execution/backends/claude/session/claude-provider-session-lifecycle.js";
import { ClaudeSdkClient } from "../../src/runtime-management/claude/client/claude-sdk-client.js";
import { RuntimeKind } from "../../src/runtime-management/runtime-kind-enum.js";
import { verifyClaudeSessionResumable } from "../../src/agent-execution/backends/claude/session/claude-session-resume-check.js";
const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), "ho-"));
const id = "11111111-1111-4111-8111-111111111111", kind = RuntimeKind.CLAUDE_AGENT_SDK;
it("the refusal of another account's conversation reaches the restore unchanged, and nothing is started", async () => {
  const home = dir(), memory = dir(); const accounts = new RuntimeAccounts(dir(), home); setRuntimeAccounts(accounts);
  const add = accounts.beginAdd(kind); accounts.finishAdd(add, { email: "x@example.invalid" } as never);
  expect(accountForConversation(kind, memory, id).accountId).toBe("default"); // no record: the user's own
  recordConversationAccount(kind, memory, id, { accountId: "default", signInRevision: 0 });
  accounts.use(kind, add.accountId);
  const lifecycle = ClaudeProviderSessionLifecycle.restore(id, "run");
  const process = new ClaudeSessionProcess({ lifecycle, onOpened() {}, onFrame: async () => {}, onExit() {},
    beginOpenSession: (binding: { sessionId: string }) => new ClaudeSdkClient().beginStreamingSession({
      resolveOptions: () => ({ account: accountForConversation(kind, memory, binding.sessionId) }) as never }) } as never);
  const error = await verifyClaudeSessionResumable(process as never, id).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ConversationOnAnotherAccountError);
  expect((error as ConversationOnAnotherAccountError).platformAgentRunId).toBe(id);
  accounts.use(kind, "default"); expect(accountForConversation(kind, memory, id).accountId).toBe("default");
  // the same line, another identity
  accounts.recordIdentity(accounts.environmentOf(kind), { email: "a@example.invalid" } as never);
  recordConversationAccount(kind, memory, id, accounts.environmentOf(kind));
  accounts.recordIdentity(accounts.environmentOf(kind), { email: "b@example.invalid" } as never);
  expect(() => accountForConversation(kind, memory, id)).toThrow(ConversationOnAnotherAccountError);
  expect(fs.existsSync(path.join(home, ".claude", "projects"))).toBe(false);
});
