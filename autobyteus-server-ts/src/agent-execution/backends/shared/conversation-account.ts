import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { RuntimeKind } from "../../../runtime-management/runtime-kind-enum.js";
import { getRuntimeAccounts } from "../../../runtime-management/runtime-accounts/runtime-accounts.js";
import type { ProcessAccount, RuntimeAccountEnvironment } from "../../../runtime-management/runtime-accounts/runtime-account-types.js";
import { ConversationOnAnotherAccountError } from "../../errors.js";

/** The account a run's provider conversation was begun on: one small file in the run's own folder, for all four runtimes. */
type ConversationAccount = Readonly<{ runtimeKind: string; conversationId: string; accountId: string; identityId?: string }>;
type RunFolder = string | null | undefined;

const FILE_NAME = "conversation_account.json";

const mayReopen = (runFolder: string, kind: RuntimeKind, conversationId: string, account: ProcessAccount): boolean => {
  let text: string;
  try { text = fs.readFileSync(path.join(runFolder, FILE_NAME), "utf8"); } catch (error) {
    // Every conversation from before accounts existed was begun on the user's own sign-in.
    return (error as NodeJS.ErrnoException).code === "ENOENT" && account.accountId === "default";
  }
  try {
    const stored = JSON.parse(text) as ConversationAccount;
    return stored.runtimeKind === kind && stored.conversationId === conversationId && stored.accountId === account.accountId
      && (!stored.identityId || !account.identityId || stored.identityId === account.identityId);
  } catch { return false; }
};

/**
 * The account a run's program starts on: the one in use. A saved conversation of another account is refused here, before
 * any program starts, and the run's owner continues it in a fresh one. Asked when a run starts or is restored; a program
 * reopened inside a live run stays on that run's own account (`RuntimeAccounts.launchFor` with its id).
 */
export const accountForConversation = (
  kind: RuntimeKind, runFolder: RunFolder, savedConversationId: string | null,
): RuntimeAccountEnvironment => {
  const account = getRuntimeAccounts().launchFor(kind);
  if (savedConversationId && !(runFolder ? mayReopen(runFolder, kind, savedConversationId, account) : account.accountId === "default")) {
    throw new ConversationOnAnotherAccountError(kind, savedConversationId);
  }
  return account;
};

/** Written once the conversation's id is known. Without an account (a provider relay) there is nothing to write. */
export const recordConversationAccount = (
  kind: RuntimeKind, runFolder: RunFolder, conversationId: string, account: ProcessAccount | null,
): void => {
  if (!runFolder || !account) return;
  const value: ConversationAccount = { runtimeKind: kind, conversationId, accountId: account.accountId,
    ...(account.identityId ? { identityId: account.identityId } : {}) };
  const temporary = path.join(runFolder, `${FILE_NAME}.${randomUUID()}.tmp`);
  try {
    fs.mkdirSync(runFolder, { recursive: true });
    fs.writeFileSync(temporary, JSON.stringify(value));
    fs.renameSync(temporary, path.join(runFolder, FILE_NAME));
  } catch (error) {
    try { fs.rmSync(temporary, { force: true }); } catch { /* there is no folder to clean */ }
    // The run goes on; its next restore then finds no matching file and hands over.
    console.warn("CONVERSATION_ACCOUNT_NOT_SAVED", { runFolder, reason: (error as NodeJS.ErrnoException).code ?? "unknown" });
  }
};
