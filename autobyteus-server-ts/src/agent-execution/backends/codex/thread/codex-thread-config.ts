import type { JsonObject } from "../codex-app-server-json.js";
import type { CodexConversationProvider } from "./codex-relay-provider.js";
import type { CodexSandboxMode } from "../../../../runtime-management/codex/codex-sandbox-mode-setting.js";

const asTrimmedString = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value.trim() : null;

export enum CodexApprovalPolicy {
  UNTRUSTED = "untrusted",
  ON_FAILURE = "on-failure",
  NEVER = "never",
  ON_REQUEST = "on-request",
}

export type CodexThreadConfig = {
  model: string | null;
  workingDirectory: string;
  reasoningEffort: string | null;
  serviceTier: string | null;
  approvalPolicy: CodexApprovalPolicy;
  sandbox: CodexSandboxMode;
  baseInstructions: string | null;
  developerInstructions: string | null;
  appServerConfig?: JsonObject | null;
  /** The relay provider of the run's conversation; `null`: Codex's own sign-in, or what its app-server was launched with. */
  provider: CodexConversationProvider | null;
  dynamicTools: JsonObject[] | null;
};

export const buildCodexThreadConfig = (input: {
  model: string | null;
  workingDirectory: string;
  reasoningEffort: string | null;
  serviceTier: string | null;
  approvalPolicy: CodexApprovalPolicy;
  sandbox: CodexSandboxMode;
  baseInstructions?: string | null;
  developerInstructions?: string | null;
  appServerConfig?: JsonObject | null;
  provider?: CodexConversationProvider | null;
  dynamicTools?: JsonObject[] | null;
}): CodexThreadConfig => ({
  model: input.model,
  workingDirectory: input.workingDirectory,
  reasoningEffort: input.reasoningEffort,
  serviceTier: input.serviceTier,
  approvalPolicy: input.approvalPolicy,
  sandbox: input.sandbox,
  baseInstructions: asTrimmedString(input.baseInstructions),
  developerInstructions: asTrimmedString(input.developerInstructions),
  appServerConfig: input.appServerConfig ?? null,
  provider: input.provider ?? null,
  dynamicTools: Array.isArray(input.dynamicTools) ? input.dynamicTools : null,
});
