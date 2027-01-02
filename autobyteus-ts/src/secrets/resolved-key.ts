import type { KeyProblem } from './key-problem.js';
import type { SecretValue } from './secret-value.js';

/** The facts that belong to one key and move with it when another key is put in use. */
export type KeyFacts = Readonly<{
  /** Only a Qwen key: the address the key belongs to. */
  baseUrl?: string;
  /** Only a Vertex AI Search key: the serving config path the key belongs to. */
  servingConfig?: string;
}>;

/** One key as a consumer uses it: the value with the facts that belong to it. Never stored. */
export type ResolvedKey = KeyFacts & Readonly<{
  keyring: string;
  organizationId: string;
  label: string;
  value: SecretValue;
  /** The other node's vault it came from, or `null` for this node's own. */
  vault: KeyProblem['vault'];
}>;
