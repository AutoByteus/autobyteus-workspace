import { RequestError, type McpServer } from "@agentclientprotocol/sdk";
import { RuntimeNotSignedInStartError } from "../../domain/runtime-not-signed-in-error.js";
import { describeAcpError } from "../../../runtime-management/acp/acp-error-message.js";
import { RuntimeKind } from "../../../runtime-management/runtime-kind-enum.js";
import type { AgentToolMcpDescriptor } from "../../../agent-tools/mcp/agent-tool-mcp-session.js";
import type {
  AcpAgentSessionProfile,
  AcpSessionEffect,
  AcpSessionEffectContext,
  AcpConfigSelection,
  AcpConfigOptionValue,
  AcpSessionOpenAnswer,
} from "../acp/acp-agent-session-profile.js";
import { buildGrokBuildCallUsagePayload, buildGrokBuildTurnUsagePayload } from "./grok-build-usage.js";
import {
  buildGrokBuildCompactionStatusPayload,
  interpretGrokCompactionUpdate,
} from "./grok-build-compaction-status-payload.js";
import { grokBuildModelEfforts } from "../../../runtime-management/grok/grok-build-launch-profile.js";
import { projectGrokToolCall } from "./grok-build-tool-projection.js";
import {
  GROK_STEER_SETTLED_METHOD,
  grokBuildRunningTurnMessages,
  interpretGrokSteerSettled,
} from "./grok-build-running-turn-messages.js";
import {
  GROK_QUEUE_CHANGED_METHOD,
  interpretGrokQueueChanged,
  interpretGrokSessionUpdate,
  interpretGrokTurnCompleted,
} from "./grok-build-prompt-signals.js";

const GROK_SESSION_NOTIFICATION_METHOD = "_x.ai/session_notification";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

/**
 * Grok Build session concerns: `_meta.rules` carries the composed AutoByteus prompt into
 * Grok's system prompt, `_meta.yoloMode` mirrors auto-execute, Agent Tools MCP attaches over
 * HTTP, and only usage, context compaction, Grok's prompt signals
 * (the prompt it runs, from `_x.ai/queue/changed`, and its end, `turn_completed`) and what became of a
 * message sent into a running turn are read from `_x.ai/*` traffic. The prompt signals let the session show a
 * turn Grok starts itself (a provider-started turn, e.g. after a background command ended; autobyteus-517).
 */
export const grokBuildSessionProfile: AcpAgentSessionProfile = Object.freeze({
  sessionMeta: (input: Readonly<{ composedPrompt: string; autoExecuteTools: boolean }>) => ({
    rules: input.composedPrompt,
    yoloMode: input.autoExecuteTools,
  }),

  mcpServers: (descriptor: AgentToolMcpDescriptor): McpServer[] => [
    { type: "http", name: descriptor.name, url: descriptor.serverUrl, headers: [] },
  ],

  toolListReadTimeoutMs: 15_000,

  projectToolCall: projectGrokToolCall,

  // Grok CLI 2.0.31 sends `in_progress` only with a command's output, never when it starts (autobyteus-1065).
  omitsToolCallStart: true,

  isCompactCommand: (text: string) => /^\/compact(?:\s|$)/.test(text),

  runningTurnMessages: grokBuildRunningTurnMessages,

  interpretSessionUpdate: interpretGrokSessionUpdate,

  interpretExtNotification: (
    method: string,
    params: Record<string, unknown>,
    context: AcpSessionEffectContext,
  ): AcpSessionEffect[] => {
    if (method === GROK_QUEUE_CHANGED_METHOD) {
      const effect = interpretGrokQueueChanged(params);
      return effect ? [effect] : [];
    }
    if (method === GROK_STEER_SETTLED_METHOD) {
      const effect = interpretGrokSteerSettled(params);
      return effect ? [effect] : [];
    }
    if (method === GROK_SESSION_NOTIFICATION_METHOD && isRecord(params.update)) {
      const completed = interpretGrokTurnCompleted(params.update);
      if (completed) {
        const payload = buildGrokBuildTurnUsagePayload(params.update.usage, context, completed);
        return payload ? [{ kind: "usage", payload }, completed] : [completed];
      }
      if (params.update.sessionUpdate === "response_completed") {
        const payload = buildGrokBuildCallUsagePayload(params.update.usage, context);
        return payload ? [{ kind: "usage", payload }] : [];
      }
      const compaction = interpretGrokCompactionUpdate(params.update, params);
      if (compaction) return [compaction];
    }
    // Announcements, settings, queue entries without a running prompt, session bookkeeping:
    // never chat content.
    return [];
  },

  // Reapply even the default: a restored session can retain the previous model's effort.
  configSelection: ({ model, reasoningEffort }: AcpConfigSelection, opened: AcpSessionOpenAnswer): AcpConfigOptionValue[] => {
    if (!model) return [];
    const choices = [{ configId: "model", value: model }];
    const efforts = grokBuildModelEfforts(opened.models, model);
    if (efforts) {
      const value = reasoningEffort && efforts.values.includes(reasoningEffort) ? reasoningEffort : efforts.defaultValue;
      choices.push({ configId: "reasoning_effort", value });
    }
    return choices;
  },

  buildCompactionStatusPayload: buildGrokBuildCompactionStatusPayload,

  // Grok CLI 1.0.92 (PRB-005): `session/resume` of a session it has no file for answers `data.code` `FS_NOT_FOUND`. A present
  // session whose workspace folder was removed resumes normally (PRB-009), so the code alone is exact.
  isMissingSession: (error: unknown, _sessionId: string): boolean =>
    error instanceof RequestError && (error.data as { code?: unknown } | undefined)?.code === "FS_NOT_FOUND",
  // Grok CLI 1.0.97 signed out (SD-B4): `session/new` answers -32000 "Authentication required", data "no auth method id
  // provided". The code is generic, so the message decides.
  notSignedInStartError: (error: unknown): RuntimeNotSignedInStartError | null =>
    error instanceof RequestError && error.code === -32000 && /^authentication required\b/i.test(error.message)
      ? new RuntimeNotSignedInStartError(RuntimeKind.GROK_BUILD, describeAcpError(error))
      : null,
});
