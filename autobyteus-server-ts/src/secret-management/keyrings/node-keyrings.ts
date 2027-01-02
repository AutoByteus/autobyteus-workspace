import type { KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import { keyProblemText } from "autobyteus-ts/secrets/key-problem.js";
import type { ResolvedKey } from "autobyteus-ts/secrets/resolved-key.js";
import { SharedVaultClient, type SharedVaultTarget, type SharedVaultView } from "autobyteus-ts/secrets/shared-vault-client.js";
import { VaultRequestError, vaultUrl } from "autobyteus-ts/secrets/shared-vault-https.js";
import { readVaultAccessKey } from "autobyteus-ts/secrets/vault-access-key.js";
import type { KeyringSummary } from "autobyteus-ts/secrets/shared-vault-messages.js";
import { SecretVaultError } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import { noKey, organizationGone, type StoredKeyring } from "./keyring-index.js";
import type { OrganizationChange, NewOrganization, OwnKeyrings } from "./own-keyrings.js";
import type { VaultConnection, VaultConnectionStore } from "./vault-connection-store.js";

export type KeyDescription = Readonly<{ label: string } | { problem: KeyProblem }>;
export type ConnectedRing = KeyringSummary & Readonly<{ choice: string | null }>;
/** Labels by organization ID; not `complete` while a connected vault cannot be read, so a missing ID need not be a removed organization. */
export type OrganizationNames = Readonly<{ labels: ReadonlyMap<string, string>; complete: boolean }>;
type Connection = { saved: VaultConnection; client: SharedVaultClient };
export type ConnectedView = Readonly<{
  vault: Omit<SharedVaultView, "keyrings"> & { kind: "connected"; ownKeysUnused: readonly string[] };
  keyrings: readonly ConnectedRing[];
}>;

const noKeyInUse = (keyring: string): KeyProblem =>
  ({ problem: "NO_KEY_IN_USE", keyring, label: null, vault: null });

const removed = (keyring: string, label: string): KeyProblem => ({ problem: "KEY_REMOVED", keyring, label, vault: null });

export const keyringSummary = (id: string, { inUse, organizations }: StoredKeyring): KeyringSummary =>
  ({ id, inUse, organizations: organizations.map(({ id, label, key }) => ({ id, label, key })) });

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
    // One migration commits the index and connection together. Do not parse a connection before it completed.
    if (!this.testTarget) await this.own.list();
    const saved = this.testTarget ? { ...this.testTarget, organizationChoices: {} } : await this.store.read();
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
    const organizationChoices = Object.fromEntries(Object.entries(previous?.saved.organizationChoices ?? {}).filter(([id, choice]) =>
      answer.keyrings.find(ring => ring.id === id)?.organizations.some(item => item.id === choice)));
    const saved = { address, nodeName: answer.name, access, organizationChoices };
    await this.store.save(saved);
    this.connection = Promise.resolve({ saved, client });
    return this.withChoices(answer.keyrings, saved);
  }

  async disconnect(): Promise<void> {
    await this.store.remove();
    this.connection = Promise.resolve(null);
  }

  private withChoices(rings: readonly KeyringSummary[], saved: VaultConnection): ConnectedRing[] {
    const result = rings.map(ring => ({ ...ring, choice: saved.organizationChoices[ring.id] ?? null }));
    for (const [id, choice] of Object.entries(saved.organizationChoices)) {
      if (!rings.some(ring => ring.id === id)) result.push({ id, choice, inUse: null, organizations: [] });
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
      .filter(([id, ring]) => ring.organizations.some(item => item.key)
        && !keyrings.some(other => other.id === id && other.organizations.some(item => item.key)))
      .map(([id]) => id) : [];
    return { vault: { kind: "connected", ...details, ownKeysUnused }, keyrings: this.withChoices(keyrings, conn.saved) };
  }

  /** The label of every organization this node knows, its own and the connected vault's. Never waits for an unreachable vault twice. */
  async organizationNames(): Promise<OrganizationNames> {
    const own = Object.values(await this.own.list());
    const vault = await (await this.current())?.client.heldList();
    const organizations = [...(vault?.keyrings ?? []), ...own].flatMap(ring => ring.organizations);
    return { labels: new Map(organizations.map(({ id, label }) => [id, label])), complete: !vault || vault.state === "READY" };
  }

  async list(): Promise<readonly KeyringSummary[]> { return (await this.view()).keyrings; }

  private async selected(keyring: string): Promise<{ organization: { id: string; label: string } } | { problem: KeyProblem }> {
    const ring = (await this.own.list())[keyring];
    const organization = ring?.organizations.find(item => item.id === ring.inUse);
    if (!organization) return { problem: noKeyInUse(keyring) };
    if (!organization.key) return { problem: removed(keyring, organization.label) };
    return { organization };
  }

  async resolve(keyring: string): Promise<ResolvedKey> {
    const conn = await this.current();
    if (conn) return conn.client.resolve(keyring, conn.saved.organizationChoices[keyring]);
    const selection = await this.selected(keyring);
    if ("problem" in selection) return this.unavailable(selection.problem);
    const key = await this.own.read(keyring, selection.organization.id);
    if (!key) return this.unavailable(removed(keyring, selection.organization.label));
    const { addedAt: _addedAt, ...resolved } = key;
    return resolved;
  }

  private unavailable(problem: KeyProblem): never {
    throw new SecretVaultError("NOT_FOUND", false, problem.problem, { detail: keyProblemText(problem), keyProblem: problem });
  }

  async describe(keyring: string): Promise<KeyDescription> {
    const conn = await this.current();
    const selection = conn ? await conn.client.describe(keyring, conn.saved.organizationChoices[keyring])
      : await this.selected(keyring);
    return "problem" in selection ? selection : { label: selection.organization.label };
  }

  readKey(keyring: string, organizationId: string): Promise<ResolvedKey | null> {
    return this.own.read(keyring, organizationId);
  }
  async addOrganization(keyring: string, key: NewOrganization): Promise<void> { await this.own.add(keyring, key); }
  async changeOrganization(keyring: string, organizationId: string, change: OrganizationChange): Promise<void> {
    await this.own.update(keyring, organizationId, change);
  }
  async removeKey(keyring: string, organizationId: string): Promise<void> { await this.own.removeKey(keyring, organizationId); }
  async removeOrganization(keyring: string, organizationId: string): Promise<void> {
    await this.own.removeOrganization(keyring, organizationId);
  }

  async useOrganization(keyring: string, organizationId: string): Promise<void> {
    const conn = await this.current();
    if (!conn) return this.own.use(keyring, organizationId);
    const ring = (await conn.client.list()).keyrings.find(item => item.id === keyring);
    const organization = ring?.organizations.find(item => item.id === organizationId);
    if (!ring || !organization) throw organizationGone();
    if (!organization.key) throw noKey();
    const organizationChoices = { ...conn.saved.organizationChoices };
    if (ring.inUse === organizationId) delete organizationChoices[keyring];
    else organizationChoices[keyring] = organizationId;
    const saved = { ...conn.saved, organizationChoices };
    await this.store.save(saved);
    conn.saved = saved;
  }
}
