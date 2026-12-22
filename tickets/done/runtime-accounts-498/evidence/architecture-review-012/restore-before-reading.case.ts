import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { it } from "vitest";
import { RuntimeAccounts, setRuntimeAccounts } from "../../src/runtime-management/runtime-accounts/runtime-accounts.js";
import { accountForConversation, recordConversationAccount } from "../../src/agent-execution/backends/shared/conversation-account.js";
import { RuntimeKind } from "../../src/runtime-management/runtime-kind-enum.js";
const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), "r5-")); const kind = RuntimeKind.CODEX_APP_SERVER, thread = "0199";
it("R5 a restore between the end of a sign-in as another person and the reading of its identity", () => {
  const accounts = new RuntimeAccounts(dir(), dir()); setRuntimeAccounts(accounts); const run = dir();
  accounts.recordIdentity(accounts.environmentOf(kind), { email: "a@example.invalid" } as never);
  recordConversationAccount(kind, run, thread, accounts.environmentOf(kind));
  let ended = 0; const signInEnded = () => { accounts.signInEnded(kind, "default"); ended = accounts.environmentOf(kind).signInRevision; };
  // SR-015's rule: another account, or older than the number signInEnded last gave
  const isOutdated = (p: { accountId: string; signInRevision: number }) => p.accountId !== accounts.activeEnvironment(kind).accountId || p.signInRevision < ended;
  signInEnded(); const reading = accounts.environmentOf(kind); // the node starts reading who signed in
  let live: { accountId: string; signInRevision: number } | null = null;
  try { live = accountForConversation(kind, run, thread); console.info("R5 message in the window: the first person's thread is reopened"); }
  catch (e) { console.info("R5 message in the window: hand-over"); }
  if (live) recordConversationAccount(kind, run, thread, live as never);
  const r = accounts.recordIdentity(reading, { email: "b@example.invalid" } as never);
  console.info("R5 reading: another person", r.changed, "| SR-015 isOutdated(live run)", live && isOutdated(live), "| SR-014 isCurrent(live run)", live && accounts.isCurrent(kind, live));
  try { accountForConversation(kind, run, thread); console.info("R5 next restore: resumed"); } catch { console.info("R5 next restore: hand-over"); }
});
