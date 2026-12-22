import { accountForRead } from "../../runtime-management/agent-runtimes/runtime-read-account.js";
import { resolve as resolvePath } from "node:path";
import { agentRuntimeName } from "@autobyteus/agent-presentation-contracts";
import type { ModelInfo } from "autobyteus-ts/llm/models.js";
import { LLMRuntime } from "autobyteus-ts/llm/runtimes.js";
import type { LlmProviderService } from "../../llm-management/llm-providers/services/llm-provider-service.js";
import { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import type {
  AgentRuntimeSignInReader,
  SignInReading,
} from "../../runtime-management/agent-runtimes/agent-runtime-sign-in-reader.js";

/** What a not-configured credential lacks, when the adapter can tell; `null` when it cannot (an unknown reading, a failed read, an unsupported runtime). */
export type ApplicationMissingCredential =
  | Readonly<{ kind: "SIGN_IN" }>
  /** `providerName` is the provider whose key is missing; `null` when the key belongs to the runtime itself. */
  | Readonly<{ kind: "API_KEY"; providerName: string | null }>;

export type ApplicationProviderCredentialReadiness = Readonly<{
  configured: boolean;
  reason: string | null;
  /** Always `null` when `configured`. */
  missing: ApplicationMissingCredential | null;
}>;

export type ApplicationCredentialAuthority =
  | Readonly<{ kind: "provider"; providerId: string }>
  | Readonly<{ kind: "codex_workspace"; workspaceRootPath: string }>
  /** A runtime whose own login decides (`claude auth status`, `agy models`, Grok's login), read once per process. */
  | Readonly<{ kind: "runtime_sign_in"; runtimeKind: SignInRuntimeKind }>
  /** The DeepSeek key in the AutoByteus vault, which the credential proxy adds to dsh's model calls. */
  | Readonly<{ kind: "deepseek_harness_key" }>
  | Readonly<{
      kind: "no_credential";
      runtime: LLMRuntime.OLLAMA | LLMRuntime.LMSTUDIO;
    }>
  /** An AutoByteus model whose runtime has no credential owner. */
  | Readonly<{ kind: "unsupported"; runtime: string }>;

/** The runtimes signed in by their own login, not per workspace (Codex) and not by a vault key (DeepSeek Harness). */
export type SignInRuntimeKind =
  | RuntimeKind.CLAUDE_AGENT_SDK
  | RuntimeKind.ANTIGRAVITY_CLI
  | RuntimeKind.GROK_BUILD;

export type ApplicationCredentialAuthorityInput = Readonly<{
  runtimeKind: RuntimeKind;
  model: ModelInfo;
  workspaceRootPath: string;
}>;

export type ApplicationProviderCredentialReadinessPort = {
  resolveAuthority(input: ApplicationCredentialAuthorityInput): ApplicationCredentialAuthority;
  getAuthorityCacheKey(authority: ApplicationCredentialAuthority): string | null;
  getReadiness(
    authority: ApplicationCredentialAuthority,
  ): Promise<ApplicationProviderCredentialReadiness>;
};

/**
 * Signed in, or no sign-in required, is configured; otherwise the runtime's reason text. A `signedOut` reading says what
 * is missing: the sign-in, or (`signedOutMissing`) the runtime's own key; an `unknown` reading says nothing.
 */
const toReadiness = (
  label: string,
  reading: SignInReading,
  signedOutMissing: ApplicationMissingCredential,
): ApplicationProviderCredentialReadiness => {
  switch (reading.state) {
    case "signedIn":
    case "notRequired":
      return { configured: true, reason: null, missing: null };
    case "signedOut":
      return {
        configured: false,
        reason: `${label} authentication is unavailable: ${reading.detail}`,
        missing: signedOutMissing,
      };
    case "unknown":
      return {
        configured: false,
        reason: `${label} authentication is unavailable: ${reading.detail}`,
        missing: null,
      };
  }
};

const SIGN_IN_MISSING: ApplicationMissingCredential = Object.freeze({ kind: "SIGN_IN" });
/** DeepSeek Harness has no sign-in: its reading is `signedOut` when its key is not in the vault. */
const RUNTIME_KEY_MISSING: ApplicationMissingCredential = Object.freeze({ kind: "API_KEY", providerName: null });

export class ApplicationProviderCredentialReadinessAdapter
implements ApplicationProviderCredentialReadinessPort {
  constructor(private readonly dependencies: {
    llmProviderService: Pick<LlmProviderService, "getProviderCredentialSetting">;
    /** The one owner of runtime sign-in reads (Codex `account/read`, `claude auth status`, `agy models`, Grok's login). */
    signInReader: Pick<AgentRuntimeSignInReader, "read">;
  }) {}

  resolveAuthority(
    input: ApplicationCredentialAuthorityInput,
  ): ApplicationCredentialAuthority {
    switch (input.runtimeKind) {
      case RuntimeKind.CODEX_APP_SERVER:
        return Object.freeze({
          kind: "codex_workspace",
          workspaceRootPath: resolvePath(input.workspaceRootPath.trim()),
        });
      case RuntimeKind.CLAUDE_AGENT_SDK:
      case RuntimeKind.ANTIGRAVITY_CLI:
      case RuntimeKind.GROK_BUILD:
        return Object.freeze({ kind: "runtime_sign_in", runtimeKind: input.runtimeKind });
      case RuntimeKind.DEEPSEEK_HARNESS:
        return Object.freeze({ kind: "deepseek_harness_key" });
      case RuntimeKind.AUTOBYTEUS:
        return this.resolveAutoByteusAuthority(input.model);
    }
  }

  getAuthorityCacheKey(authority: ApplicationCredentialAuthority): string | null {
    switch (authority.kind) {
      case "provider":
        return JSON.stringify([authority.kind, authority.providerId]);
      case "codex_workspace":
        return JSON.stringify([authority.kind, authority.workspaceRootPath]);
      case "runtime_sign_in":
        return JSON.stringify([authority.kind, authority.runtimeKind]);
      case "deepseek_harness_key":
        return JSON.stringify([authority.kind]);
      case "no_credential":
        return JSON.stringify([authority.kind, authority.runtime]);
      case "unsupported":
        return null;
    }
  }

  async getReadiness(
    authority: ApplicationCredentialAuthority,
  ): Promise<ApplicationProviderCredentialReadiness> {
    switch (authority.kind) {
      case "provider":
        return this.readProviderReadiness(authority.providerId);
      case "codex_workspace":
        return toReadiness(agentRuntimeName(RuntimeKind.CODEX_APP_SERVER), await this.dependencies.signInReader.read(
          RuntimeKind.CODEX_APP_SERVER,
          { cwd: authority.workspaceRootPath, account: accountForRead(RuntimeKind.CODEX_APP_SERVER) },
        ), SIGN_IN_MISSING);
      case "runtime_sign_in":
        return toReadiness(agentRuntimeName(authority.runtimeKind), await this.dependencies.signInReader.read(
          authority.runtimeKind,
          { cwd: process.cwd(), account: accountForRead(authority.runtimeKind) },
        ), SIGN_IN_MISSING);
      case "deepseek_harness_key":
        return toReadiness(agentRuntimeName(RuntimeKind.DEEPSEEK_HARNESS), await this.dependencies.signInReader.read(
          RuntimeKind.DEEPSEEK_HARNESS,
          { cwd: process.cwd(), account: accountForRead(RuntimeKind.DEEPSEEK_HARNESS) },
        ), RUNTIME_KEY_MISSING);
      case "no_credential":
        return { configured: true, reason: null, missing: null };
      case "unsupported":
        return {
          configured: false,
          reason: `Credential readiness is unsupported for model runtime '${authority.runtime}'.`,
          missing: null,
        };
    }
  }

  private resolveAutoByteusAuthority(model: ModelInfo): ApplicationCredentialAuthority {
    switch (model.runtime) {
      case LLMRuntime.API:
      case LLMRuntime.OPENAI_COMPATIBLE:
        return this.providerAuthority(model.provider_id, model.runtime);
      case LLMRuntime.OLLAMA:
      case LLMRuntime.LMSTUDIO:
        return Object.freeze({ kind: "no_credential", runtime: model.runtime });
      default:
        return Object.freeze({ kind: "unsupported", runtime: String(model.runtime) });
    }
  }

  private providerAuthority(
    providerId: string,
    runtime: string,
  ): ApplicationCredentialAuthority {
    const normalized = providerId.trim();
    return normalized
      ? Object.freeze({ kind: "provider", providerId: normalized })
      : Object.freeze({ kind: "unsupported", runtime });
  }

  private async readProviderReadiness(
    providerId: string,
  ): Promise<ApplicationProviderCredentialReadiness> {
    try {
      const setting = await this.dependencies.llmProviderService
        .getProviderCredentialSetting(providerId, RuntimeKind.AUTOBYTEUS);
      return setting.apiKeyConfigured
        ? { configured: true, reason: null, missing: null }
        : {
            configured: false,
            reason: `Provider '${setting.provider.name}' has no configured credential.`,
            missing: { kind: "API_KEY", providerName: setting.provider.name },
          };
    } catch (error) {
      return {
        configured: false,
        reason: `Provider credential readiness could not be determined: ${
          error instanceof Error ? error.message : String(error)
        }`,
        missing: null,
      };
    }
  }
}
