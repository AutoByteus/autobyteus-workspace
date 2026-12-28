import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RuntimeAccounts } from "../../../../../../src/runtime-management/runtime-accounts/runtime-accounts.js";
import { ownRuntimeAccounts } from "../../../../../helpers/runtime-account-fixtures.js";
import {
  accountForConversation,
  isConversationOnAnotherAccount,
  recordConversationAccount,
} from "../../../../../../src/agent-execution/backends/shared/conversation-account.js";
import { ConversationOnAnotherAccountError, SavedRuntimeSessionMissingError } from "../../../../../../src/agent-execution/errors.js";
import { RuntimeKind } from "../../../../../../src/runtime-management/runtime-kind-enum.js";

const FILE = "conversation_account.json";
const CONVERSATION = "conversation-one";
const KINDS = [RuntimeKind.CODEX_APP_SERVER, RuntimeKind.CLAUDE_AGENT_SDK, RuntimeKind.GROK_BUILD, RuntimeKind.ANTIGRAVITY_CLI];

let node: ReturnType<typeof ownRuntimeAccounts>;
let run: string;
let accounts: RuntimeAccounts;

beforeEach(() => {
  node = ownRuntimeAccounts();
  accounts = node.accounts;
  run = path.join(node.root, "run");
});
afterEach(() => { node.restore(); vi.restoreAllMocks(); });

const addAccount = (kind: RuntimeKind): string => node.add(kind);
const signedInAs = (kind: RuntimeKind, email: string) => node.signedInAs(kind, email);
const refuses = (kind: RuntimeKind) =>
  expect(() => accountForConversation(kind, run, CONVERSATION)).toThrow(ConversationOnAnotherAccountError);
const record = (kind: RuntimeKind) => recordConversationAccount(kind, run, CONVERSATION, accounts.launchFor(kind));

describe.each(KINDS)("may a saved %s conversation be reopened on the account in use?", (kind) => {
  it("yes on the account it was begun on, no on another one, and again yes after switching back", () => {
    record(kind);
    expect(accountForConversation(kind, run, CONVERSATION).accountId).toBe("default");
    const added = addAccount(kind);
    accounts.use(kind, added);
    refuses(kind);
    accounts.use(kind, "default");
    expect(accountForConversation(kind, run, CONVERSATION).accountId).toBe("default");
  });

  it("no when somebody else is signed in on the same line; yes for the same person", () => {
    signedInAs(kind, "first@example.invalid");
    record(kind);
    signedInAs(kind, "first@example.invalid");
    expect(accountForConversation(kind, run, CONVERSATION).accountId).toBe("default");
    signedInAs(kind, "other@example.invalid");
    refuses(kind);
  });

  it("yes while one of the two identities isn't known", () => {
    record(kind);
    signedInAs(kind, "first@example.invalid");
    expect(accountForConversation(kind, run, CONVERSATION).accountId).toBe("default");
  });

  it("without a file: yes on the user's own sign-in, no on an added account", () => {
    expect(accountForConversation(kind, run, CONVERSATION).accountId).toBe("default");
    accounts.use(kind, addAccount(kind));
    refuses(kind);
  });
});

const kind = RuntimeKind.CODEX_APP_SERVER;

it.each([
  ["not JSON", "{"],
  ["no object", "null"],
  ["about another conversation", JSON.stringify({ runtimeKind: kind, conversationId: "older", accountId: "default" })],
  ["about another runtime", JSON.stringify({ runtimeKind: "grok_build", conversationId: CONVERSATION, accountId: "default" })],
])("a file that is %s hands over", (_name, text) => {
  fs.mkdirSync(run);
  fs.writeFileSync(path.join(run, FILE), text);
  refuses(kind);
});

describe("isConversationOnAnotherAccount (autobyteus-959)", () => {
  const onAnother = () => isConversationOnAnotherAccount(kind, run, accounts.environmentOf(kind));

  it("yes for another account or another person on the same line; no on the account and person it was begun with", () => {
    signedInAs(kind, "first@example.invalid");
    record(kind);
    expect(onAnother()).toBe(false);
    const added = addAccount(kind);
    accounts.use(kind, added);
    expect(onAnother()).toBe(true);
    accounts.use(kind, "default");
    expect(onAnother()).toBe(false);
    signedInAs(kind, "other@example.invalid");
    expect(onAnother()).toBe(true);
  });

  it("no when it is not known: no file, a file that can't be read, or another runtime's conversation", () => {
    accounts.use(kind, addAccount(kind));
    expect(onAnother()).toBe(false);
    fs.mkdirSync(run);
    fs.writeFileSync(path.join(run, FILE), "{");
    expect(onAnother()).toBe(false);
    fs.writeFileSync(path.join(run, FILE), JSON.stringify({ runtimeKind: "grok_build", conversationId: CONVERSATION, accountId: "default" }));
    expect(onAnother()).toBe(false);
  });
});

it("a new conversation is never asked about, and starts on the account in use", () => {
  record(kind);
  const added = addAccount(kind);
  accounts.use(kind, added);
  expect(accountForConversation(kind, run, null).accountId).toBe(added);
});

it("keeps ids only: no email reaches the run's folder, and no temporary file stays", () => {
  signedInAs(kind, "first@example.invalid");
  const account = accounts.launchFor(kind);
  recordConversationAccount(kind, run, CONVERSATION, account);
  expect(fs.readdirSync(run)).toEqual([FILE]);
  expect(JSON.parse(fs.readFileSync(path.join(run, FILE), "utf8"))).toEqual({
    runtimeKind: kind, conversationId: CONVERSATION, accountId: "default", identityId: account.identityId,
  });
});

it("writes nothing for a relayed run", () => {
  recordConversationAccount(kind, run, CONVERSATION, null);
  expect(fs.existsSync(run)).toBe(false);
});

it("a failed write is logged and doesn't fail the run", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  fs.writeFileSync(run, "a file where the folder should be");
  expect(() => record(kind)).not.toThrow();
  expect(warn).toHaveBeenCalledWith("CONVERSATION_ACCOUNT_NOT_SAVED", { runFolder: run, reason: expect.any(String) });
});

it("the refusal is a kind of lost session, so the existing renewal handles it, and names no account", () => {
  accounts.use(kind, addAccount(kind));
  try { accountForConversation(kind, run, CONVERSATION); expect.unreachable(); } catch (error) {
    expect(error).toBeInstanceOf(SavedRuntimeSessionMissingError);
    expect(error).toMatchObject({ platformAgentRunId: CONVERSATION, runtimeKind: kind });
    expect((error as Error).message).not.toContain("@");
  }
});
