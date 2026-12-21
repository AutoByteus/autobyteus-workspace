import type { KeyFacts, ResolvedKey } from "autobyteus-ts/secrets/resolved-key.js";
import { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import { secretId, type SecretId } from "autobyteus-ts/secrets/vault/secret-id.js";
import { SecretVaultError } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import type { VaultEntries } from "../entries/vault-entries.js";
import {
  addedKeyEntryId,
  checkedLabel,
  firstKeyringIndex,
  freeFirstKeyLabel,
  KEYRING_INDEX_ENTRY_ID,
  KeyringChangeError,
  newKeyId,
  parseKeyringIndex,
  withKeyring,
  type KeyringIndex,
  type SavedKeyFacts,
  type StoredKey,
  type StoredKeyring,
} from "./keyring-index.js";

export type NewKey = KeyFacts & Readonly<{ label: string; value: SecretValue }>;
/** What is given changes; what is left out stays. */
export type KeyChange = KeyFacts & Readonly<{ label?: string; value?: SecretValue }>;
type VaultWrite = Readonly<{
  index: KeyringIndex;
  save?: ReadonlyArray<Readonly<{ id: SecretId; value: SecretValue }>>;
  remove?: readonly SecretId[];
}>;

const keyGone = (): KeyringChangeError => new KeyringChangeError("VAULT_KEY_NOT_FOUND", "This key no longer exists.");
const factsOf = ({ baseUrl, servingConfig }: KeyFacts): KeyFacts => ({
  ...(baseUrl === undefined ? {} : { baseUrl }),
  ...(servingConfig === undefined ? {} : { servingConfig }),
});

/**
 * The keyrings of this node's own vault: the only writer of `vault.keyrings` and of every key's entry. Each change
 * waits for the one before it and writes the index and the value's entry in one transaction (BL-3), so a failed
 * change changes nothing. It knows nothing of other nodes.
 */
export class OwnKeyrings {
  private lastChange: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly entries: VaultEntries,
    private readonly now: () => Date = () => new Date(),
  ) {}

  // A connected node compares this timestamp to invalidate a cached value. Two serialized changes
  // can finish in the same clock tick (and a system clock can move backwards).
  private replacedAt(key: StoredKey): string {
    const now = this.now().getTime();
    return new Date(key.addedAt === null ? now : Math.max(now, Date.parse(key.addedAt) + 1)).toISOString();
  }

  /** Every keyring that has a key. Without an index, `KEY_INDEX_MISSING`: the labelling of the saved keys has failed. */
  async list(): Promise<KeyringIndex["keyrings"]> {
    return (await this.readIndex()).keyrings;
  }

  /** The key with its value; `null` when the keyring has no such key. */
  async read(keyring: string, keyId: string): Promise<(ResolvedKey & Readonly<{ addedAt: string | null }>) | null> {
    return this.serialized(async () => {
      const key = (await this.readIndex()).keyrings[keyring]?.keys.find(({ id }) => id === keyId);
      if (!key) return null;
      const value = await this.entries.read(secretId(key.entryId));
      return { keyring, keyId: key.id, label: key.label, addedAt: key.addedAt, value, vault: null, ...factsOf(key) };
    });
  }

  /** The first key of a keyring is put in use; a later one is not. */
  add(keyring: string, input: NewKey): Promise<StoredKey> {
    return this.change(async (index) => {
      const current = index.keyrings[keyring];
      const id = newKeyId();
      const key: StoredKey = {
        id,
        label: checkedLabel(current, input.label),
        entryId: addedKeyEntryId(keyring, id),
        addedAt: this.now().toISOString(),
        ...factsOf(input),
      };
      const next: StoredKeyring = { inUse: current ? current.inUse : id, keys: [...(current?.keys ?? []), key] };
      return {
        result: key,
        write: { index: withKeyring(index, keyring, next), save: [{ id: secretId(key.entryId), value: input.value }] },
      };
    });
  }

  /** `addedAt` changes with the value or a fact that belongs to it, never with the label. */
  update(keyring: string, keyId: string, input: KeyChange): Promise<StoredKey> {
    return this.change(async (index) => {
      const { current, key } = this.require(index, keyring, keyId);
      const facts = factsOf(input);
      const valueChanged = input.value !== undefined
        || (facts.baseUrl !== undefined && facts.baseUrl !== key.baseUrl)
        || (facts.servingConfig !== undefined && facts.servingConfig !== key.servingConfig);
      const changed: StoredKey = {
        ...key,
        ...facts,
        label: input.label === undefined ? key.label : checkedLabel(current, input.label, keyId),
        addedAt: valueChanged ? this.replacedAt(key) : key.addedAt,
      };
      return {
        result: changed,
        write: {
          index: withKeyring(index, keyring, {
            ...current, keys: current.keys.map((candidate) => candidate.id === keyId ? changed : candidate),
          }),
          save: input.value === undefined ? [] : [{ id: secretId(key.entryId), value: input.value }],
        },
      };
    });
  }

  /** Removing the key in use leaves none in use: the owner chooses the next one. */
  remove(keyring: string, keyId: string): Promise<void> {
    return this.change(async (index) => {
      const { current, key } = this.require(index, keyring, keyId);
      return {
        result: undefined,
        write: {
          index: withKeyring(index, keyring, {
            inUse: current.inUse === keyId ? null : current.inUse,
            keys: current.keys.filter(({ id }) => id !== keyId),
          }),
          remove: [secretId(key.entryId)],
        },
      };
    });
  }

  use(keyring: string, keyId: string): Promise<void> {
    return this.change(async (index) => {
      const { current } = this.require(index, keyring, keyId);
      return { result: undefined, write: { index: withKeyring(index, keyring, { ...current, inUse: keyId }) } };
    });
  }

  /** Whether the saved keys are labelled already. */
  async hasIndex(): Promise<boolean> {
    return this.entries.has(KEYRING_INDEX_ENTRY_ID);
  }

  /**
   * Writes the first index once, from the keys a vault from before labels holds (data contract C7): each becomes the
   * key "Default", in use. Nothing happens when there is an index.
   */
  async labelSavedKeys(keyrings: readonly string[], facts: SavedKeyFacts): Promise<void> {
    await this.serialized(async () => {
      if (await this.hasIndex()) return;
      const saved: string[] = [];
      for (const keyring of keyrings) if (await this.entries.has(secretId(keyring))) saved.push(keyring);
      await this.save({ index: firstKeyringIndex(saved, facts) });
      await this.readIndex();
    });
  }

  /**
   * The file import of provider keys: the value of the key that has the keyring's fixed entry, whatever its label is
   * now, or a new key "Default". All in one transaction.
   */
  importSavedKeys(
    imports: ReadonlyArray<Readonly<{ keyring: string; value: SecretValue }>>,
    other: ReadonlyArray<Readonly<{ id: SecretId; value: SecretValue }>>,
  ): Promise<void> {
    return this.change(async (index) => {
      let next = index;
      const save = [...other];
      for (const { keyring, value } of imports) {
        const current = next.keyrings[keyring];
        const existing = current?.keys.find(({ entryId }) => entryId === keyring);
        const key: StoredKey = existing
          ? { ...existing, addedAt: this.replacedAt(existing) }
          : {
              id: newKeyId(),
              label: freeFirstKeyLabel(current),
              entryId: keyring,
              addedAt: this.now().toISOString(),
            };
        next = withKeyring(next, keyring, {
          inUse: current ? current.inUse : key.id,
          keys: existing ? current!.keys.map((candidate) => candidate.id === key.id ? key : candidate) : [...(current?.keys ?? []), key],
        });
        save.push({ id: secretId(keyring), value });
      }
      return { result: undefined, write: { index: next, save } };
    });
  }

  private require(index: KeyringIndex, keyring: string, keyId: string): { current: StoredKeyring; key: StoredKey } {
    const current = index.keyrings[keyring];
    const key = current?.keys.find(({ id }) => id === keyId);
    if (!current || !key) throw keyGone();
    return { current, key };
  }

  private change<T>(plan: (index: KeyringIndex) => Promise<{ result: T; write: VaultWrite }>): Promise<T> {
    return this.serialized(async () => {
      const { result, write } = await plan(await this.readIndex());
      await this.save(write);
      return result;
    });
  }

  private serialized<T>(action: () => Promise<T>): Promise<T> {
    const next = this.lastChange.then(action, action);
    this.lastChange = next.catch(() => undefined);
    return next;
  }

  private async save(write: VaultWrite): Promise<void> {
    const index = SecretValue.fromString(JSON.stringify(write.index));
    await this.entries.write({
      save: [{ id: KEYRING_INDEX_ENTRY_ID, value: index }, ...(write.save ?? [])],
      remove: write.remove,
    });
  }

  private async readIndex(): Promise<KeyringIndex> {
    let text: string;
    try {
      text = (await this.entries.read(KEYRING_INDEX_ENTRY_ID)).revealToTrustedConsumer();
    } catch (error) {
      if (error instanceof SecretVaultError && error.code === "NOT_FOUND") {
        throw new SecretVaultError("KEY_INDEX_MISSING", true, "KEY_INDEX_MISSING", {
          detail: "the saved keys were not labelled; see Server Settings → Migrations",
        });
      }
      throw error;
    }
    try {
      return parseKeyringIndex(text);
    } catch (cause) {
      throw this.entries.markCorrupt(cause);
    }
  }
}
