import type { KeyProblem, KeyProblemKind } from './key-problem.js';
import { keyProblemText } from './key-problem.js';
import type { ResolvedKey } from './resolved-key.js';
import { SecretValue } from './secret-value.js';
import { requestSharedVault, VaultRequestError, type SharedRequest } from './shared-vault-https.js';
import { sharedVaultList, sharedVaultRead, type KeyringSummary, type OrganizationSummary } from './shared-vault-messages.js';
import type { VaultAccessKey } from './vault-access-key.js';
import { SecretVaultError } from './vault/secret-vault-types.js';

const FRESH_MS = 60_000;
const RETRY_MS = 30_000;
const MAX_AGE_MS = 24 * 60 * 60_000;

type Held = { value: SecretValue; addedAt: string | null; confirmed: number };
export type SharedVaultState = 'READY' | 'NOT_REACHABLE' | 'ACCESS_KEY_REFUSED' | 'SHARING_OFF';
export type SharedVaultTarget = Readonly<{ address: string; access: VaultAccessKey; nodeName: string }>;
export type SharedVaultView = Readonly<{
  name: string; address: string; state: SharedVaultState; lastReachedAt: string | null;
  keyrings: readonly KeyringSummary[];
}>;
type Selection = { organization: OrganizationSummary & { key: NonNullable<OrganizationSummary['key']> } } | { problem: KeyProblem };

const heldId = (ring: string, id: string) => ring + '/' + id;

/** One connection. Choices come from the caller; neither this cache nor its values are persisted. */
export class SharedVaultClient {
  private name: string;
  private rings: readonly KeyringSummary[] = [];
  private state: SharedVaultState = 'NOT_REACHABLE';
  private reached: number | null = null;
  private refreshAt = 0;
  private refreshing?: Promise<void>;
  private revision = 0;
  /** The vault was asked at least once since the start, whether it answered or not. */
  private asked = false;
  private readonly held = new Map<string, Held>();

  constructor(
    private readonly target: SharedVaultTarget,
    private readonly callerName: () => Promise<string>,
    private readonly send: (request: SharedRequest) => Promise<unknown> = requestSharedVault,
    private readonly now: () => number = Date.now,
  ) { this.name = target.nodeName; }

  private request = async (fingerprintOnly: boolean, read?: SharedRequest['read']) =>
    this.send({ address: this.target.address, access: this.target.access, name: await this.callerName(), fingerprintOnly, read });

  /** Validate a proposed target before it is saved; unlike normal use, distinguish a wrong certificate. */
  async connect(fingerprintOnly: boolean): Promise<SharedVaultView> {
    await this.fetchList(fingerprintOnly, true);
    return this.snapshot();
  }

  askAnew(): void { this.refreshAt = 0; }

  async list(force = false): Promise<SharedVaultView> {
    if (force || this.now() >= this.refreshAt) await this.refresh();
    return this.snapshot();
  }

  /**
   * The list held now, for names on a page. Only the first attempt since the start is waited for; later a due renewal
   * runs behind, so a vault that cannot be reached holds up no page and no model call.
   */
  async heldList(): Promise<SharedVaultView> {
    if (!this.asked) await this.refresh();
    else if (this.now() >= this.refreshAt) void this.refresh();
    return this.snapshot();
  }

  private snapshot(): SharedVaultView {
    return {
      address: this.target.address, name: this.name, state: this.state, keyrings: this.rings,
      lastReachedAt: this.reached === null ? null : new Date(this.reached).toISOString(),
    };
  }

  private refresh(): Promise<void> {
    this.refreshing ??= this.fetchList(false, false).finally(() => { this.refreshing = undefined; });
    return this.refreshing;
  }

  private async fetchList(fingerprintOnly: boolean, connecting: boolean): Promise<void> {
    const revision = this.revision;
    try {
      const result = sharedVaultList(await this.request(fingerprintOnly));
      if (revision !== this.revision) return;
      this.revision++;
      this.state = 'READY';
      this.rings = result.keyrings;
      this.name = result.node.name;
      this.reached = this.now();
      this.refreshAt = this.reached + FRESH_MS;
      const current = new Map(this.rings.flatMap(ring => ring.organizations.map(item => [heldId(ring.id, item.id), item.key] as const)));
      for (const [id, held] of this.held) {
        const key = current.get(id);
        if (!key || key.addedAt !== held.addedAt || this.reached - held.confirmed >= MAX_AGE_MS) this.held.delete(id);
        else held.confirmed = this.reached;
      }
    } catch (error) {
      if (connecting) throw error instanceof VaultRequestError ? error : new VaultRequestError('UNREACHABLE');
      if (revision === this.revision) this.failed(error);
    } finally {
      this.asked = true;
    }
  }

  private failed(error: unknown): void {
    this.refreshAt = 0;
    if (error instanceof VaultRequestError && (error.reason === 'REFUSED' || error.reason === 'SHARING_OFF')) {
      this.revision++;
      this.held.clear();
      this.rings = [];
      this.reached = null;
      this.state = error.reason === 'REFUSED' ? 'ACCESS_KEY_REFUSED' : 'SHARING_OFF';
      return;
    }
    this.state = 'NOT_REACHABLE';
    for (const [id, held] of this.held) if (this.now() - held.confirmed >= MAX_AGE_MS) this.held.delete(id);
    if (this.held.size) this.refreshAt = this.now() + RETRY_MS;
  }

  private problem(keyring: string, problem: KeyProblemKind, label: string | null = null): KeyProblem {
    return { keyring, problem, label, vault: { name: this.name, address: this.target.address } };
  }

  private selected(keyring: string, choice: string | null): Selection {
    const ring = this.rings.find(item => item.id === keyring);
    const organization = ring?.organizations.find(item => item.id === (choice ?? ring.inUse));
    if (this.state === 'ACCESS_KEY_REFUSED' || this.state === 'SHARING_OFF') {
      return { problem: this.problem(keyring, this.state) };
    }
    if (this.state === 'NOT_REACHABLE') {
      const held = organization && this.held.get(heldId(keyring, organization.id));
      if (!held || this.now() - held.confirmed >= MAX_AGE_MS) {
        return { problem: this.problem(keyring, 'VAULT_NOT_REACHABLE', organization?.label) };
      }
    }
    if (!organization) return { problem: this.problem(keyring, choice ? 'KEY_REMOVED' : 'NO_KEY_IN_USE') };
    if (!organization.key) return { problem: this.problem(keyring, 'KEY_REMOVED', organization.label) };
    return { organization: { ...organization, key: organization.key } };
  }

  async describe(keyring: string, choice: string | null = null): Promise<Selection> {
    const fresh = this.now() < this.refreshAt;
    await this.list();
    const selection = this.selected(keyring, choice);
    if (!fresh || 'organization' in selection) return selection;
    // The owner may just have selected a key. An outage backs off only for keys already held.
    await this.refresh();
    return this.selected(keyring, choice);
  }

  private unavailable(problem: KeyProblem): never {
    throw new SecretVaultError('NOT_FOUND', false, problem.problem, { detail: keyProblemText(problem), keyProblem: problem });
  }

  async resolve(keyring: string, choice: string | null = null): Promise<ResolvedKey> {
    const selected = await this.describe(keyring, choice);
    if ('problem' in selected) return this.unavailable(selected.problem);
    const { id: organizationId, label, key: facts } = selected.organization;
    const id = heldId(keyring, organizationId);
    const held = this.held.get(id);
    const vault = { name: this.name, address: this.target.address };
    if (held && this.now() - held.confirmed < MAX_AGE_MS) {
      const { addedAt: _version, ...summary } = facts;
      return { keyring, organizationId, label, ...summary, value: held.value, vault };
    }

    const revision = this.revision;
    try {
      const answer = sharedVaultRead(await this.request(false, { keyring, organizationId }), organizationId);
      const { value: raw, addedAt, ...summary } = answer;
      const value = SecretValue.fromString(raw);
      if (revision === this.revision) {
        this.held.set(id, { value, addedAt, confirmed: this.now() });
        if (addedAt !== facts.addedAt) this.askAnew();
      } else {
        const current = this.selected(keyring, choice);
        if ('problem' in current) return this.unavailable(current.problem);
      }
      return { keyring, ...summary, value, vault };
    } catch (error) {
      if (error instanceof SecretVaultError) throw error;
      if (error instanceof VaultRequestError && error.reason === 'KEY_REMOVED') {
        this.held.delete(id);
        await this.refresh();
        const current = this.selected(keyring, choice);
        return this.unavailable('problem' in current ? current.problem : this.problem(keyring, 'KEY_REMOVED', label));
      }
      if (revision === this.revision) this.failed(error);
      const problem = this.state === 'ACCESS_KEY_REFUSED' || this.state === 'SHARING_OFF' ? this.state : 'VAULT_NOT_REACHABLE';
      return this.unavailable(this.problem(keyring, problem, label));
    }
  }
}
