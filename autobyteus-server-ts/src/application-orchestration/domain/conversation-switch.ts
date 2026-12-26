import { isDeepStrictEqual } from "node:util";
import type { ApplicationExecutionResourceRef } from "@autobyteus/application-sdk-contracts";

/** The runtime, model and model settings a conversation runs on, or shall switch to. */
export type ConversationLaunch = Readonly<{
  runtimeKind: string;
  llmModelIdentifier: string;
  llmConfig: Readonly<Record<string, unknown>> | null;
}>;

/** The `memberAddress` of an agent binding's one conversation; a Team binding's conversations are its members'. */
export const AGENT_CONVERSATION = "";

/**
 * A waiting switch (autobyteus-98): the launch one conversation shall switch to. Written with the Save that asks for it,
 * and removed when the conversation runs on it. A conversation has at most one.
 */
export type ConversationSwitch = ConversationLaunch & Readonly<{
  bindingId: string;
  memberAddress: string;
  /** When it was saved: a removal names it, so an older attempt never removes a newer Save's switch. */
  savedAt: string;
}>;

/** The same runtime, model and model settings; no settings and empty settings are the same. */
export const isSameConversationLaunch = (left: ConversationLaunch, right: ConversationLaunch): boolean =>
  left.runtimeKind === right.runtimeKind && left.llmModelIdentifier === right.llmModelIdentifier
  && isDeepStrictEqual(left.llmConfig ?? {}, right.llmConfig ?? {});

/** Whether two references name the same agent or team. */
export const isSameExecutionResource = (left: ApplicationExecutionResourceRef, right: ApplicationExecutionResourceRef): boolean => {
  if (left.kind !== right.kind) return false;
  return left.source === "bundle"
    ? right.source === "bundle" && left.localId === right.localId
    : right.source === "shared" && left.definitionId === right.definitionId;
};
