import type { KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import { keyProblemText } from "autobyteus-ts/secrets/key-problem.js";
import type { ResolvedKey } from "autobyteus-ts/secrets/resolved-key.js";
import type { KeyringSummary } from "autobyteus-ts/secrets/shared-vault-messages.js";
import { SecretVaultError } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import type { StoredKeyring } from "./keyring-index.js";
import type { KeyChange, NewKey, OwnKeyrings } from "./own-keyrings.js";

/** The key in use without its value, or why there is none. */
export type KeyDescription = Readonly<{ label: string } | { problem: KeyProblem }>;

const noKeyInUse = (keyring: string): KeyProblem =>
  ({ problem: "NO_KEY_IN_USE", keyring, label: null, vault: null });

const unavailable = (problem: KeyProblem): SecretVaultError =>
  new SecretVaultError("NOT_FOUND", false, problem.problem, { detail: keyProblemText(problem), keyProblem: problem });

export const keyringSummary = (id: string, { inUse, keys }: StoredKeyring): KeyringSummary =>
  ({ id, inUse, keys: keys.map(({ entryId: _entryId, ...key }) => key) });

/** Where this node's keyrings come from, and which key of each counts as in use here. */
export class NodeKeyrings {
  constructor(private readonly own: OwnKeyrings) {}

  async list(): Promise<readonly KeyringSummary[]> {
    return Object.entries(await this.own.list()).map(([id, keyring]) => keyringSummary(id, keyring));
  }

  /** The key in use with its value; a `SecretVaultError` with its `keyProblem` when there is none. */
  async resolve(keyring: string): Promise<ResolvedKey> {
    const inUse = (await this.own.list())[keyring]?.inUse;
    const key = inUse ? await this.own.read(keyring, inUse) : null;
    if (!key) throw unavailable(noKeyInUse(keyring));
    const { addedAt: _addedAt, ...resolved } = key;
    return resolved;
  }

  /** The label of the key in use, without reading its value. */
  async describe(keyring: string): Promise<KeyDescription> {
    const stored = (await this.own.list())[keyring];
    const key = stored?.keys.find(({ id }) => id === stored.inUse);
    return key ? { label: key.label } : { problem: noKeyInUse(keyring) };
  }

  /** A key of this node's own vault with its value; `null` when it is gone. */
  readKey(keyring: string, keyId: string): Promise<ResolvedKey | null> {
    return this.own.read(keyring, keyId);
  }

  async addKey(keyring: string, key: NewKey): Promise<void> {
    await this.own.add(keyring, key);
  }

  async changeKey(keyring: string, keyId: string, change: KeyChange): Promise<void> {
    await this.own.update(keyring, keyId, change);
  }

  async removeKey(keyring: string, keyId: string): Promise<void> {
    await this.own.remove(keyring, keyId);
  }

  /** The owner's "Use" on this node's page. */
  async use(keyring: string, keyId: string): Promise<void> {
    await this.own.use(keyring, keyId);
  }
}
