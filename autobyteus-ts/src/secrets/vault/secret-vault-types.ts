import type { KeyProblem } from "../key-problem.js";

export type SecretStorageState = "MISSING" | "CONFIGURED";

export type SecretVaultHealth =
  | { state: "READY" }
  | { state: "LOCKED"; instructionCode: "SECRET_VAULT_LOCKED" }
  | { state: "UNAVAILABLE"; instructionCode: "SECRET_VAULT_UNAVAILABLE" }
  | { state: "CORRUPT"; instructionCode: "SECRET_VAULT_CORRUPT" }
  | { state: "INCOMPATIBLE"; instructionCode: "SECRET_VAULT_INCOMPATIBLE" };

export type SecretVaultErrorCode =
  | "NOT_FOUND"
  | "ACCESS_DENIED"
  | "VAULT_UNAVAILABLE"
  | "VAULT_LOCKED"
  | "INCOMPATIBLE_FORMAT"
  | "CORRUPT_VAULT"
  | "CORRUPT_STORED_VALUE"
  | "READ_ONLY"
  | "KEY_INDEX_MISSING"
  | "KEY_UNAVAILABLE"
  | "PROVIDER_UNKNOWN"
  | "TEST_VAULT_LOCATION_INVALID"
  | "TEST_VAULT_LOCATION_FORBIDDEN"
  | "TEST_VAULT_NOT_FOUND"
  | "TEST_VAULT_UNAVAILABLE"
  | "TEST_VAULT_EDIT_SETTING_INVALID"
  | "TEST_VAULT_EDIT_WITHOUT_SELECTOR";

export class SecretVaultError extends Error {
  /** Value-free guidance (a location, a command, a provider), when given. */
  readonly detail: string | undefined;
  /** Set when a key is missing for a reason its user can act on (data contract C11). */
  readonly keyProblem: KeyProblem | undefined;

  /**
   * The message is the instruction code, followed by `detail` when given.
   */
  constructor(
    readonly code: SecretVaultErrorCode,
    readonly retryable: boolean,
    readonly instructionCode: string,
    options?: { cause?: unknown; detail?: string; keyProblem?: KeyProblem },
  ) {
    super(
      options?.detail ? `${instructionCode}: ${options.detail}` : instructionCode,
      options?.cause === undefined ? undefined : { cause: options.cause },
    );
    this.detail = options?.detail;
    this.keyProblem = options?.keyProblem;
    this.name = "SecretVaultError";
  }

  toJSON(): { code: SecretVaultErrorCode; retryable: boolean; instructionCode: string } {
    return { code: this.code, retryable: this.retryable, instructionCode: this.instructionCode };
  }
}

export const READY_SECRET_VAULT_HEALTH: SecretVaultHealth = Object.freeze({ state: "READY" });

export const vaultHealthFromError = (error: unknown): SecretVaultHealth => {
  if (!(error instanceof SecretVaultError)) {
    return { state: "UNAVAILABLE", instructionCode: "SECRET_VAULT_UNAVAILABLE" };
  }
  switch (error.code) {
    case "VAULT_LOCKED":
      return { state: "LOCKED", instructionCode: "SECRET_VAULT_LOCKED" };
    case "INCOMPATIBLE_FORMAT":
      return { state: "INCOMPATIBLE", instructionCode: "SECRET_VAULT_INCOMPATIBLE" };
    case "CORRUPT_VAULT":
    case "CORRUPT_STORED_VALUE":
      return { state: "CORRUPT", instructionCode: "SECRET_VAULT_CORRUPT" };
    default:
      return { state: "UNAVAILABLE", instructionCode: "SECRET_VAULT_UNAVAILABLE" };
  }
};
