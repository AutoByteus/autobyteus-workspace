import { describeAcpError } from "../../../runtime-management/acp/acp-error-message.js";
import { RequestError, type SessionNotification } from "@agentclientprotocol/sdk";
import type { AcpPromptNotice, AcpSessionEffect } from "../acp/acp-agent-session-profile.js";
import { GROK_PROVIDER_TURN_NOTICE_SENDER_ID } from "../../domain/system-task-notification-senders.js";

export const GROK_QUEUE_CHANGED_METHOD = "_x.ai/queue/changed";

const TRAILING_UUID = /[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

const nonEmptyString = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value : null;

/** A client prompt is a bare UUID. Grok can give its own prompt different prefixes in each frame. */
const identity = (value: unknown) => {
  const name = nonEmptyString(value);
  if (!name) return null;
  const uuid = TRAILING_UUID.exec(name)?.[0];
  return { promptId: uuid ?? name, startedByAgent: name !== uuid };
};

/**
 * Grok announces every prompt it starts itself as `remote-turn-<uuid>`, its own wake-ups too. A wake gets its real name
 * later, in its note and its end; a message that missed its turn keeps this one to its end, as does a wake that did
 * nothing (autobyteus-925).
 */
const hasNoRealName = (value: unknown): boolean => nonEmptyString(value)?.startsWith("remote-turn-") === true;

/** Keep the reason for waking up, not instructions surrounding a goal or a watched task. */
const noticeText = (text: string): string => {
  const reminder = /^<system-reminder>([\s\S]*)<\/system-reminder>$/.exec(text);
  if (reminder) return reminder[1]!.trim();
  if (text.startsWith('<system_notification source="goal">')) {
    const objective = /<objective>([\s\S]*?)<\/objective>/.exec(text)?.[1]?.trim();
    if (objective) return `Continuing the goal: ${objective}`;
  }
  if (text.startsWith("<system_notification>")) {
    const task = /<task>([\s\S]*?)<\/task>/.exec(text)?.[1];
    const title = task && /^title:[ \t]*(.+)$/m.exec(task)?.[1]?.trim();
    if (title) return `Background task: ${title}`;
  }
  return text;
};

const noticeFor = (value: unknown): AcpPromptNotice | null => {
  const text = nonEmptyString(value)?.trim();
  const content = text && noticeText(text);
  return content ? { content, senderId: GROK_PROVIDER_TURN_NOTICE_SENDER_ID } : null;
};

export const interpretGrokQueueChanged = (params: Record<string, unknown>): AcpSessionEffect | null => {
  const prompt = identity(params.runningPromptId);
  if (!prompt) return null;
  // The text of a `remote-turn-` announcement is no note: it can be the user's own message, and a wake's note follows.
  const hasNote = prompt.startedByAgent && !hasNoRealName(params.runningPromptId);
  return { kind: "prompt_running", ...prompt, notice: hasNote ? noticeFor(params.runningText) : null };
};

/** Grok 2.x sends the note separately. The prompt id belongs to params, not update._meta. */
export const interpretGrokSessionUpdate = ({ update, _meta }: SessionNotification): AcpSessionEffect[] => {
  if (update.sessionUpdate !== "user_message_chunk" || update.content?.type !== "text") return [];
  const prompt = identity(_meta?.promptId);
  if (!prompt?.startedByAgent) return [];
  const notice = noticeFor(update.content.text);
  return notice ? [{ kind: "prompt_notice", promptId: prompt.promptId, notice }] : [];
};

const failureText = ({ error, agent_result }: Record<string, unknown>): string => {
  if (error && typeof error === "object") {
    const { code, message, data } = error as Record<string, unknown>;
    if (typeof code === "number" && typeof message === "string" && message.trim()) {
      return describeAcpError(new RequestError(code, message, data));
    }
  }
  return nonEmptyString(agent_result) ?? "Grok gave no reason.";
};

export const interpretGrokTurnCompleted = (update: Record<string, unknown>): Extract<AcpSessionEffect, { kind: "prompt_completed" }> | null => {
  if (update.sessionUpdate !== "turn_completed") return null;
  const prompt = identity(update.prompt_id);
  const stopReason = nonEmptyString(update.stop_reason);
  if (!prompt || !stopReason) return null;
  return {
    kind: "prompt_completed", promptId: prompt.promptId, stopReason,
    failure: stopReason === "error" ? failureText(update) : null,
    mayBeResentMessage: hasNoRealName(update.prompt_id),
  };
};
