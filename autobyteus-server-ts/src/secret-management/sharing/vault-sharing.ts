import { EventEmitter } from "node:events";
import type { SharedVaultList, SharedVaultRead } from "autobyteus-ts/secrets/shared-vault-messages.js";
import { VAULT_KEY_PREFIX } from "autobyteus-ts/secrets/vault-access-key.js";
import { generateCredential, generateRecordId, hashSecret, hashesEqual } from "../../node-access/domain/credential-secret.js";
import type { ClientRevocationListener, CredentialVerification } from "../../node-access/domain/credential-verification.js";
import { NODE_ACCESS_REFUSALS } from "../../node-access/domain/node-access-refusal.js";
import { isKeyringId } from "../catalog/provider-credential-catalog.js";
import { KeyringChangeError } from "../keyrings/keyring-index.js";
import { keyringSummary } from "../keyrings/node-keyrings.js";
import type { OwnKeyrings } from "../keyrings/own-keyrings.js";
import type { AccessKeyRecord, SharingRecord, VaultSharingFile } from "./vault-sharing-file.js";

const summary = ({ id, name, createdAt, lastUse }: AccessKeyRecord) => ({ id, name, createdAt, lastUse });
const comparable = (name: string) => name.replace(/\s+/g, "").toLowerCase();
const gone = () => new KeyringChangeError("VAULT_KEY_NOT_FOUND", "This access key no longer exists.");

export class SharedReadRefused extends Error {
  constructor(readonly code: "VAULT_SHARING_OFF" | "VAULT_KEY_NOT_FOUND" | "NODE_CREDENTIAL_INVALID", message: string) {
    super(message);
  }
}

/** C3 + C4: the gate verifies a bearer from memory; only registered shared reads record its use. */
export class VaultSharing {
  readonly prefix = VAULT_KEY_PREFIX;
  private readonly events = new EventEmitter();
  private record: SharingRecord;

  constructor(
    private readonly file: VaultSharingFile,
    private readonly own: () => OwnKeyrings,
    private readonly nodeName: () => Promise<string>,
    private readonly now: () => Date = () => new Date(),
  ) { this.record = file.load(); }

  get enabled(): boolean { return this.record.sharing; }
  listAccessKeys() { return this.record.accessKeys.map(summary); }

  private save(record: SharingRecord): void {
    this.file.save(record);
    this.record = record;
  }

  setEnabled(sharing: boolean): void {
    this.save({ ...this.record, sharing });
  }

  private name(input: string, except?: string): string {
    const name = input.trim();
    if (!name) throw new KeyringChangeError("VAULT_INPUT_INVALID", "Enter a name.", "label");
    if (this.record.accessKeys.some(key => key.id !== except && comparable(key.name) === comparable(name))) {
      throw new KeyringChangeError("VAULT_LABEL_TAKEN", "An access key with this name already exists.");
    }
    return name;
  }

  create(name: string, fingerprint: string) {
    const bearer = generateCredential(this.prefix);
    const record = {
      id: generateRecordId("vak-rec"), name: this.name(name), createdAt: this.now().toISOString(),
      hash: hashSecret(bearer), lastUse: null,
    };
    this.save({ ...this.record, accessKeys: [...this.record.accessKeys, record] });
    return { accessKey: bearer + "." + fingerprint, record: summary(record) };
  }

  rename(id: string, name: string) {
    if (!this.record.accessKeys.some(key => key.id === id)) throw gone();
    const accessKeys = this.record.accessKeys.map(key => key.id === id ? { ...key, name: this.name(name, id) } : key);
    this.save({ ...this.record, accessKeys });
    return this.listAccessKeys();
  }

  revoke(id: string) {
    const accessKeys = this.record.accessKeys.filter(key => key.id !== id);
    if (accessKeys.length === this.record.accessKeys.length) throw gone();
    this.save({ ...this.record, accessKeys });
    this.events.emit("revoked", { kind: "vault_client", id, refusal: NODE_ACCESS_REFUSALS.credentialRevoked });
    return this.listAccessKeys();
  }

  onClientRevoked(listener: ClientRevocationListener): () => void {
    this.events.on("revoked", listener);
    return () => this.events.off("revoked", listener);
  }

  verify(credential: string): CredentialVerification {
    const hash = hashSecret(credential);
    const key = this.record.accessKeys.find(item => hashesEqual(hash, item.hash));
    return key ? { ok: true, identity: { kind: "vault_client", credentialId: key.id } }
      : { ok: false, refusal: NODE_ACCESS_REFUSALS.credentialInvalid };
  }

  private authorize(id: string): AccessKeyRecord {
    const key = this.record.accessKeys.find(item => item.id === id);
    if (!key) throw new SharedReadRefused("NODE_CREDENTIAL_INVALID", "This node does not accept this access key.");
    if (!this.enabled) throw new SharedReadRefused("VAULT_SHARING_OFF", "Vault sharing is off.");
    return key;
  }

  private used(id: string, node: string): void {
    const { lastUse } = this.authorize(id);
    const now = this.now();
    if (!node || (lastUse?.node === node && now.getTime() - Date.parse(lastUse.at) < 3_600_000)) return;
    const accessKeys = this.record.accessKeys.map(item => item.id !== id ? item :
      { ...item, lastUse: { node, at: now.toISOString() } });
    this.save({ ...this.record, accessKeys });
  }

  async list(id: string, caller: string): Promise<SharedVaultList> {
    this.authorize(id);
    const [name, index] = await Promise.all([this.nodeName(), this.own().list()]);
    this.used(id, caller);
    return { node: { name }, keyrings: Object.entries(index).map(([ring, stored]) => keyringSummary(ring, stored)) };
  }

  async read(id: string, caller: string, keyring: string, organizationId: string): Promise<SharedVaultRead> {
    this.authorize(id);
    const key = isKeyringId(keyring) ? await this.own().read(keyring, organizationId) : null;
    if (!key) throw new SharedReadRefused("VAULT_KEY_NOT_FOUND", "This key no longer exists.");
    this.used(id, caller);
    const { label, addedAt, baseUrl, servingConfig } = key;
    return { organizationId, label, addedAt, baseUrl, servingConfig, value: key.value.revealToTrustedConsumer() };
  }
}
