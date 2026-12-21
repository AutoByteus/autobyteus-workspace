/** Why a command of the Key Vault page was refused (data contract C13); the page has its own text for each code. */
export type KeyVaultRefusalCode =
  | "VAULT_IS_ANOTHER_NODES"
  | "VAULT_SHARING_AND_CONNECTION"
  | "VAULT_SET_BY_TEST_ADDRESS"
  | "VAULT_INPUT_INVALID"
  | "VAULT_KEY_NOT_FOUND"
  | "QWEN_ADDRESS_NO_ANSWER"
  | "QWEN_KEY_REFUSED"
  | "SECRET_NOT_FOUND"
  | "SECRET_REFUSED"
  | "TOKEN_REJECTED"
  | "TOKEN_CHECK_FAILED";

/** A refused command. It changed nothing, and its message never holds a value. */
export class KeyVaultRefusal extends Error {
  constructor(
    readonly code: KeyVaultRefusalCode,
    message: string,
    /** The input that is missing or not in its form. */
    readonly field?: string,
  ) {
    super(message);
    this.name = "KeyVaultRefusal";
  }
}
