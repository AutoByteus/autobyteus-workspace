import { isDeepStrictEqual } from "node:util";
import type { ApplicationAgentModelChoice, ApplicationExecutionResourceRef } from "@autobyteus/application-sdk-contracts";

/** The same runtime, model and model settings; no settings and empty settings are the same. */
export const isSameConversationLaunch = (left: ApplicationAgentModelChoice, right: ApplicationAgentModelChoice): boolean =>
  left.runtimeKind === right.runtimeKind && left.llmModelIdentifier === right.llmModelIdentifier
  && isDeepStrictEqual(left.llmConfig ?? {}, right.llmConfig ?? {});

/** Whether two references name the same agent or team. */
export const isSameExecutionResource = (left: ApplicationExecutionResourceRef, right: ApplicationExecutionResourceRef): boolean => {
  if (left.kind !== right.kind) return false;
  return left.source === "bundle"
    ? right.source === "bundle" && left.localId === right.localId
    : right.source === "shared" && left.definitionId === right.definitionId;
};
