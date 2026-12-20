import type { SessionNotification } from "@agentclientprotocol/sdk";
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
  return { kind: "prompt_running", ...prompt, notice: prompt.startedByAgent ? noticeFor(params.runningText) : null };
};

/** Grok 2.x sends the note separately. The prompt id belongs to params, not update._meta. */
export const interpretGrokSessionUpdate = ({ update, _meta }: SessionNotification): AcpSessionEffect[] => {
  if (update.sessionUpdate !== "user_message_chunk" || update.content?.type !== "text") return [];
  const prompt = identity(_meta?.promptId);
  if (!prompt?.startedByAgent) return [];
  const notice = noticeFor(update.content.text);
  return notice ? [{ kind: "prompt_notice", promptId: prompt.promptId, notice }] : [];
};

export const interpretGrokTurnCompleted = (update: Record<string, unknown>): Extract<AcpSessionEffect, { kind: "prompt_completed" }> | null => {
  if (update.sessionUpdate !== "turn_completed") return null;
  const prompt = identity(update.prompt_id);
  const stopReason = nonEmptyString(update.stop_reason);
  return prompt && stopReason ? { kind: "prompt_completed", promptId: prompt.promptId, stopReason } : null;
};
