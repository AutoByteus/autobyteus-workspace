import type { KeyFacts, ResolvedKey } from "autobyteus-ts/secrets/resolved-key.js";
import { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import { secretId, type SecretId } from "autobyteus-ts/secrets/vault/secret-id.js";
import { SecretVaultError } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import type { VaultEntries } from "../entries/vault-entries.js";
import {
  organizationEntryId,
  checkedLabel,
  organizationGone,
  noKey,
  withOrganization,
  freeFirstLabel,
  KEYRING_INDEX_ENTRY_ID,
  KeyringChangeError,
  newOrganizationId,
  parseKeyringIndex,
  withKeyring,
  type KeyringIndex,
  type StoredOrganization,
  type StoredKey,
} from "./keyring-index.js";

export type NewOrganization = KeyFacts & Readonly<{ label: string; value: SecretValue }>;
/** What is given changes; what is left out stays. */
export type OrganizationChange = KeyFacts & Readonly<{ label?: string; value?: SecretValue }>;
type VaultWrite = Readonly<{
  index: KeyringIndex;
  save?: ReadonlyArray<Readonly<{ id: SecretId; value: SecretValue }>>;
  remove?: readonly SecretId[];
}>;

const factsOf = ({ baseUrl, servingConfig }: KeyFacts): KeyFacts => ({
  ...(baseUrl === undefined ? {} : { baseUrl }),
  ...(servingConfig === undefined ? {} : { servingConfig }),
});

/**
 * The keyrings of this node's own vault: the only writer of `vault.provider-organizations` and of every key's entry. Each change
 * waits for the one before it and writes the index and the value's entry in one transaction (BL-3), so a failed
 * change changes nothing. It knows nothing of other nodes.
 */
export class OwnKeyrings {
  private lastChange: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly entries: VaultEntries,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** The timestamp is the version a connected node compares when reusing a held value. */
  private replacedAt(key: StoredKey | null): string {
    const now = this.now().getTime();
    return new Date(key?.addedAt ? Math.max(now, Date.parse(key.addedAt) + 1) : now).toISOString();
  }

  async list(): Promise<KeyringIndex["keyrings"]> {
    return (await this.readIndex()).keyrings;
  }

  async read(keyring: string, organizationId: string): Promise<(ResolvedKey & Readonly<{ addedAt: string | null }>) | null> {
    return this.serialized(async () => {
      const item = (await this.readIndex()).keyrings[keyring]?.organizations.find(({ id }) => id === organizationId);
      if (!item?.key) return null;
      const value = await this.entries.read(secretId(item.entryId));
      return { keyring, organizationId, label: item.label, addedAt: item.key.addedAt, value, vault: null, ...factsOf(item.key) };
    });
  }

  add(keyring: string, input: NewOrganization): Promise<StoredOrganization> {
    return this.change(async index => {
      const current = index.keyrings[keyring];
      const id = newOrganizationId();
      const item: StoredOrganization = {
        id, label: checkedLabel(current, input.label), entryId: organizationEntryId(keyring, id),
        key: { addedAt: this.replacedAt(null), ...factsOf(input) },
      };
      return {
        result: item,
        write: {
          index: withKeyring(index, keyring, withOrganization(current, item, true)),
          save: [{ id: secretId(item.entryId), value: input.value }],
        },
      };
    });
  }

  update(keyring: string, organizationId: string, input: OrganizationChange): Promise<StoredOrganization> {
    return this.change(async index => {
      const { current, item } = this.require(index, keyring, organizationId);
      const facts = factsOf(input);
      const changed = input.value !== undefined
        || (facts.baseUrl !== undefined && facts.baseUrl !== item.key?.baseUrl)
        || (facts.servingConfig !== undefined && facts.servingConfig !== item.key?.servingConfig);
      if (changed && !item.key && !input.value) throw new KeyringChangeError("VAULT_INPUT_INVALID", "Enter a key.", "value");
      const next: StoredOrganization = {
        ...item,
        label: input.label === undefined ? item.label : checkedLabel(current, input.label, organizationId),
        key: changed ? { ...item.key, ...facts, addedAt: this.replacedAt(item.key) } : item.key,
      };
      return {
        result: next,
        write: {
          index: withKeyring(index, keyring, withOrganization(current, next, !!input.value)),
          save: input.value ? [{ id: secretId(item.entryId), value: input.value }] : [],
        },
      };
    });
  }

  removeKey(keyring: string, organizationId: string): Promise<void> {
    return this.change(async index => {
      const { current, item } = this.require(index, keyring, organizationId);
      if (!item.key) throw noKey();
      return {
        result: undefined,
        write: {
          index: withKeyring(index, keyring, withOrganization(current, { ...item, key: null }, false)),
          remove: [secretId(item.entryId)],
        },
      };
    });
  }

  removeOrganization(keyring: string, organizationId: string): Promise<void> {
    return this.change(async index => {
      const { current, item } = this.require(index, keyring, organizationId);
      return {
        result: undefined,
        write: {
          index: withKeyring(index, keyring, {
            inUse: current.inUse === organizationId ? null : current.inUse,
            organizations: current.organizations.filter(({ id }) => id !== organizationId),
          }),
          remove: item.key ? [secretId(item.entryId)] : [],
        },
      };
    });
  }

  use(keyring: string, organizationId: string): Promise<void> {
    return this.change(async index => {
      const { current, item } = this.require(index, keyring, organizationId);
      if (!item.key) throw noKey();
      return { result: undefined, write: { index: withKeyring(index, keyring, { ...current, inUse: organizationId }) } };
    });
  }

  async hasIndex(): Promise<boolean> {
    return this.entries.has(KEYRING_INDEX_ENTRY_ID);
  }

  /** An import goes to the organization with the fixed entry, regardless of its label. */
  importSavedKeys(
    imports: ReadonlyArray<Readonly<{ keyring: string; value: SecretValue }>>,
    other: ReadonlyArray<Readonly<{ id: SecretId; value: SecretValue }>>,
  ): Promise<void> {
    return this.change(async index => {
      let next = index;
      const save = [...other];
      for (const { keyring, value } of imports) {
        const current = next.keyrings[keyring];
        const existing = current?.organizations.find(({ entryId }) => entryId === keyring);
        const item = {
          ...(existing ?? { id: newOrganizationId(), label: freeFirstLabel(current), entryId: keyring }),
          key: { ...existing?.key, addedAt: this.replacedAt(existing?.key ?? null) },
        };
        next = withKeyring(next, keyring, withOrganization(current, item, true));
        save.push({ id: secretId(keyring), value });
      }
      return { result: undefined, write: { index: next, save } };
    });
  }

  private require(index: KeyringIndex, keyring: string, organizationId: string) {
    const current = index.keyrings[keyring];
    const item = current?.organizations.find(({ id }) => id === organizationId);
    if (!current || !item) throw organizationGone();
    return { current, item };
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
          detail: "the provider organizations are not ready; see Server Settings → Migrations",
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
