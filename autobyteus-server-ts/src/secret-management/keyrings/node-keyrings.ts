import type { KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import { keyProblemText } from "autobyteus-ts/secrets/key-problem.js";
import type { ResolvedKey } from "autobyteus-ts/secrets/resolved-key.js";
import { SharedVaultClient, type SharedVaultTarget, type SharedVaultView } from "autobyteus-ts/secrets/shared-vault-client.js";
import { VaultRequestError, vaultUrl } from "autobyteus-ts/secrets/shared-vault-https.js";
import { readVaultAccessKey } from "autobyteus-ts/secrets/vault-access-key.js";
import type { KeyringSummary } from "autobyteus-ts/secrets/shared-vault-messages.js";
import { SecretVaultError } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import { KeyringChangeError, type StoredKeyring } from "./keyring-index.js";
import type { KeyChange, NewKey, OwnKeyrings } from "./own-keyrings.js";
import type { VaultConnection, VaultConnectionStore } from "./vault-connection-store.js";

export type KeyDescription = Readonly<{ label: string } | { problem: KeyProblem }>;
export type ConnectedRing = KeyringSummary & Readonly<{ choice: string | null }>;
/** Labels by key ID; not `complete` while a connected vault cannot be read, so a missing ID need not be a removed key. */
export type KeyNames = Readonly<{ labels: ReadonlyMap<string, string>; complete: boolean }>;
type Connection = { saved: VaultConnection; client: SharedVaultClient };
export type ConnectedView = Readonly<{
  vault: Omit<SharedVaultView, "keyrings"> & { kind: "connected"; ownKeysUnused: readonly string[] };
  keyrings: readonly ConnectedRing[];
}>;

const noKeyInUse = (keyring: string): KeyProblem =>
  ({ problem: "NO_KEY_IN_USE", keyring, label: null, vault: null });

export const keyringSummary = (id: string, { inUse, keys }: StoredKeyring): KeyringSummary =>
  ({ id, inUse, keys: keys.map(({ entryId: _entryId, ...key }) => key) });

/** Source and effective selection on this node. Page commands are serialized by KeyVault. */
export class NodeKeyrings {
  private connection?: Promise<Connection | null>;

  constructor(
    private readonly own: OwnKeyrings,
    private readonly store: VaultConnectionStore,
    private readonly clientFor: (target: SharedVaultTarget) => SharedVaultClient,
    readonly testTarget?: SharedVaultTarget,
  ) {}

  private current(): Promise<Connection | null> {
    return this.connection ??= this.open().catch(error => { this.connection = undefined; throw error; });
  }

  private async open(): Promise<Connection | null> {
    const saved = this.testTarget ? { ...this.testTarget, keyChoices: {} } : await this.store.read();
    return saved ? { saved, client: this.clientFor(saved) } : null;
  }

  async connected(): Promise<boolean> { return !!await this.current(); }
  askAnew(): void { void this.connection?.then(conn => conn?.client.askAnew(), () => undefined); }

  async connect(address: string, accessKey?: string): Promise<readonly ConnectedRing[]> {
    vaultUrl(address);
    const previous = await this.current();
    const access = accessKey ? readVaultAccessKey(accessKey) : previous?.saved.access;
    if (!access) throw new VaultRequestError("KEY_INCOMPLETE");
    const client = this.clientFor({ address, access, nodeName: address });
    const answer = await client.connect(!accessKey);
    const keyChoices = Object.fromEntries(Object.entries(previous?.saved.keyChoices ?? {}).filter(([id, choice]) =>
      answer.keyrings.find(ring => ring.id === id)?.keys.some(key => key.id === choice)));
    const saved = { address, nodeName: answer.name, access, keyChoices };
    await this.store.save(saved);
    this.connection = Promise.resolve({ saved, client });
    return this.withChoices(answer.keyrings, saved);
  }

  async disconnect(): Promise<void> {
    await this.store.remove();
    this.connection = Promise.resolve(null);
  }

  private withChoices(rings: readonly KeyringSummary[], saved: VaultConnection): ConnectedRing[] {
    const result = rings.map(ring => ({ ...ring, choice: saved.keyChoices[ring.id] ?? null }));
    for (const [id, choice] of Object.entries(saved.keyChoices)) {
      if (!rings.some(ring => ring.id === id)) result.push({ id, choice, inUse: null, keys: [] });
    }
    return result;
  }

  async view(check = false): Promise<ConnectedView | { vault: { kind: "own"; state: "READY" }; keyrings: readonly KeyringSummary[] }> {
    const own = Object.entries(await this.own.list());
    const conn = await this.current();
    if (!conn) return { vault: { kind: "own", state: "READY" }, keyrings: own.map(([id, ring]) => keyringSummary(id, ring)) };
    const { keyrings, ...details } = await conn.client.list(check);
    if (!this.testTarget && details.state === "READY" && details.name !== conn.saved.nodeName) {
      const updated = { ...conn.saved, nodeName: details.name };
      await this.store.save(updated);
      conn.saved = updated;
    }
    const ownKeysUnused = details.state === "READY" ? own
      .filter(([id, ring]) => ring.keys.length && !keyrings.some(item => item.id === id && item.keys.length))
      .map(([id]) => id) : [];
    return { vault: { kind: "connected", ...details, ownKeysUnused }, keyrings: this.withChoices(keyrings, conn.saved) };
  }

  /** The label of every key this node knows, its own and the connected vault's. Never waits for an unreachable vault twice. */
  async keyNames(): Promise<KeyNames> {
    const own = Object.values(await this.own.list());
    const vault = await (await this.current())?.client.heldList();
    const keys = [...(vault?.keyrings ?? []), ...own].flatMap(ring => ring.keys);
    return { labels: new Map(keys.map(({ id, label }) => [id, label])), complete: !vault || vault.state === "READY" };
  }

  async list(): Promise<readonly KeyringSummary[]> { return (await this.view()).keyrings; }

  async resolve(keyring: string): Promise<ResolvedKey> {
    const conn = await this.current();
    if (conn) return conn.client.resolve(keyring, conn.saved.keyChoices[keyring]);
    const inUse = (await this.own.list())[keyring]?.inUse;
    const key = inUse ? await this.own.read(keyring, inUse) : null;
    if (!key) {
      const problem = noKeyInUse(keyring);
      throw new SecretVaultError("NOT_FOUND", false, problem.problem, { detail: keyProblemText(problem), keyProblem: problem });
    }
    const { addedAt: _addedAt, ...resolved } = key;
    return resolved;
  }

  async describe(keyring: string): Promise<KeyDescription> {
    const conn = await this.current();
    if (conn) {
      const selection = await conn.client.describe(keyring, conn.saved.keyChoices[keyring]);
      return "key" in selection ? { label: selection.key.label } : selection;
    }
    const stored = (await this.own.list())[keyring];
    const key = stored?.keys.find(({ id }) => id === stored.inUse);
    return key ? { label: key.label } : { problem: noKeyInUse(keyring) };
  }

  readKey(keyring: string, keyId: string): Promise<ResolvedKey | null> {
    return this.own.read(keyring, keyId);
  }
  async addKey(keyring: string, key: NewKey): Promise<void> { await this.own.add(keyring, key); }
  async changeKey(keyring: string, keyId: string, change: KeyChange): Promise<void> {
    await this.own.update(keyring, keyId, change);
  }
  async removeKey(keyring: string, keyId: string): Promise<void> { await this.own.remove(keyring, keyId); }

  async use(keyring: string, keyId: string): Promise<void> {
    const conn = await this.current();
    if (!conn) return this.own.use(keyring, keyId);
    const ring = (await conn.client.list()).keyrings.find(item => item.id === keyring);
    if (!ring?.keys.some(key => key.id === keyId)) throw new KeyringChangeError("VAULT_KEY_NOT_FOUND", "This key no longer exists.");
    const keyChoices = { ...conn.saved.keyChoices };
    if (ring.inUse === keyId) delete keyChoices[keyring];
    else keyChoices[keyring] = keyId;
    const saved = { ...conn.saved, keyChoices };
    await this.store.save(saved);
    conn.saved = saved;
  }
}
