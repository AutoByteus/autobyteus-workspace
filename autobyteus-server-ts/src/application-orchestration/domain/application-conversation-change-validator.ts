import {
  ApplicationAgentTargetError,
  type ApplicationAgentModelRef,
  type ApplicationAgentModelSwitch,
} from "@autobyteus/application-sdk-contracts";
import { runtimeKindFromString } from "../../runtime-management/runtime-kind-enum.js";

/*
 * The shape of a page's or an app backend's switch and Continue requests (autobyteus-844): both are an application's own
 * input. The conversation's address is checked by the target authorization.
 */

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === "string" && Boolean(value.trim());

const invalid = (detail: string): ApplicationAgentTargetError =>
  new ApplicationAgentTargetError("INVALID_TARGET", `The application agent target is invalid: ${detail}`);

const requireModel = (value: unknown, name: "from" | "to"): ApplicationAgentModelRef => {
  if (!isRecord(value) || !runtimeKindFromString(value.runtimeKind) || !isText(value.llmModelIdentifier)) {
    throw invalid(`'${name}' names a runtime and a model.`);
  }
  return { runtimeKind: runtimeKindFromString(value.runtimeKind)!, llmModelIdentifier: value.llmModelIdentifier.trim() };
};

/** A failed turn's id as the page's entries name it. */
export const requireConversationTurnId = (value: unknown): string => {
  if (!isText(value)) throw invalid("'turnId' names a failed turn.");
  return value;
};

export const requireConversationModelSwitch = (value: unknown): ApplicationAgentModelSwitch => {
  if (!isRecord(value)) throw invalid("a switch names 'from', 'to' and 'turnId'.");
  const to = requireModel(value.to, "to");
  const llmConfig = (value.to as Record<string, unknown>).llmConfig ?? null;
  if (llmConfig !== null && !isRecord(llmConfig)) throw invalid("'to.llmConfig' is an object or null.");
  return {
    from: requireModel(value.from, "from"),
    to: { ...to, llmConfig },
    turnId: value.turnId === null || value.turnId === undefined ? null : requireConversationTurnId(value.turnId),
  };
};
