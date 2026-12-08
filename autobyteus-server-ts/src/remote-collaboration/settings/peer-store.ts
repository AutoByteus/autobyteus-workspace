import { readJsonFile, writeJsonFile } from "../../persistence/file/store-utils.js";
import {
  isoTimestamp,
  objectRecord,
  requiredArray,
  requiredString,
  requireKeys,
} from "../../run-history/store/run-execution-tree-shared-record-schemas.js";
import type { PeerRelation } from "../domain/peer-node.js";
import { remoteCollaborationSettingsPath, type AppDataDirSource } from "./settings-file-schema.js";

/**
 * One row of `peers.json` (autobyteus-661 contract §1): the peer, its public node key (`null` for a pair made before
 * node keys), where this node reaches it, its private-network machine and account and the network provider they belong
 * to (all `null` when paired by plain address; autobyteus-737 REQ-012), whose node it is, and the computer mark.
 */
export type StoredPeer = Readonly<{
  nodeId: string;
  name: string;
  publicKey: string | null;
  address: string;
  machine: string | null;
  account: string | null;
  /** The provider extension's id whose network `machine` belongs to (e.g. `private-network-tailscale`). */
  provider: string | null;
  relation: PeerRelation | null;
  computer: boolean;
  addedAt: string;
}>;

const optionalString = (value: unknown, label: string): string | null =>
  value === undefined || value === null ? null : requiredString(value, label);

const parseRelation = (value: unknown, label: string): PeerRelation | null => {
  if (value === undefined || value === null) return null;
  if (value !== "own" && value !== "teammate") throw new Error(`${label} must be "own" or "teammate" when present.`);
  return value;
};

/**
 * A row read tolerantly (Data Migration Guideline §3): the fields this node uses, each checked; unknown fields are
 * ignored and dropped on the next write. `publicKey`, `machine`, `account` and `relation` absent mean a pair made
 * before node keys (the migration's rows); `computer` absent means no mark.
 */
const parsePeer = (value: unknown, label: string): StoredPeer => {
  const peer = objectRecord(value, label);
  requireKeys(peer, ["nodeId", "name", "address", "addedAt"], label);
  if (peer.computer !== undefined && typeof peer.computer !== "boolean") throw new Error(`${label}.computer must be a boolean when present.`);
  return {
    nodeId: requiredString(peer.nodeId, `${label}.nodeId`),
    name: requiredString(peer.name, `${label}.name`),
    publicKey: optionalString(peer.publicKey, `${label}.publicKey`),
    address: requiredString(peer.address, `${label}.address`),
    machine: optionalString(peer.machine, `${label}.machine`),
    account: optionalString(peer.account, `${label}.account`),
    provider: optionalString(peer.provider, `${label}.provider`),
    relation: parseRelation(peer.relation, `${label}.relation`),
    computer: peer.computer === true,
    addedAt: isoTimestamp(peer.addedAt, `${label}.addedAt`),
  };
};

/** The exact row written: every field, `null` where unknown; `computer` only when set (contract §1, "absent otherwise"). */
const toRow = (peer: StoredPeer): Record<string, string | boolean | null> => ({
  nodeId: peer.nodeId,
  name: peer.name,
  publicKey: peer.publicKey,
  address: peer.address,
  machine: peer.machine,
  account: peer.account,
  provider: peer.provider,
  relation: peer.relation,
  ...(peer.computer ? { computer: true } : {}),
  addedAt: peer.addedAt,
});

/** A machine with no provider: a row paired over the private network that the provider migration has not converted. */
const namesNoProvider = (peer: StoredPeer): boolean => peer.machine !== null && peer.provider === null;

/**
 * `<data>/remote-collaboration/peers.json` (`{ "peers": [...] }`), written exactly with the store's atomic JSON write,
 * file mode 0600. A missing file has no peers; a file that cannot be read (for example a released file the migration
 * could not convert) is reported and never rewritten. Only `PeerDirectory` uses it.
 *
 * A row with a machine but no provider (`20261206_peer_private_network_provider` has not converted it yet) is left out
 * of the peers, with a warning: which network its machine belongs to is unknown, so it cannot be admitted or reached
 * (design-spec SR-003 §2, rule 7). Writing keeps such a row exactly as it is, so the migration converts it at a later
 * start; a peer paired again under the same node ID replaces it.
 */
export class PeerStore {
  private warnedNoProvider = 0;

  constructor(private readonly config: AppDataDirSource) {}

  filePath(): string { return remoteCollaborationSettingsPath(this.config, "peers.json"); }

  async read(): Promise<readonly StoredPeer[]> {
    const { peers, withoutProvider } = await this.readRows();
    if (withoutProvider.length > 0 && withoutProvider.length !== this.warnedNoProvider) {
      console.warn(`PEERS_WITHOUT_PROVIDER: ${withoutProvider.length} peer(s) paired over the private network name no network`
        + " provider and are left out until the peer provider migration converts them at the next start.");
    }
    this.warnedNoProvider = withoutProvider.length;
    return peers;
  }

  async write(peers: readonly StoredPeer[]): Promise<void> {
    const rows = peers.map((peer, index) => toRow(parsePeer(peer, `peers[${index}]`)));
    const written = new Set(peers.map((peer) => peer.nodeId));
    const kept = (await this.readRows()).withoutProvider.filter((row) => !written.has(row.nodeId));
    await writeJsonFile(this.filePath(), { peers: [...rows, ...kept.map((row) => row.raw)] }, { mode: 0o600 });
  }

  private async readRows(): Promise<Readonly<{ peers: readonly StoredPeer[]; withoutProvider: readonly { nodeId: string; raw: unknown }[] }>> {
    const file = objectRecord(await readJsonFile<unknown>(this.filePath(), { peers: [] }), "peers.json");
    const peers: StoredPeer[] = [];
    const withoutProvider: { nodeId: string; raw: unknown }[] = [];
    requiredArray(file.peers, "peers").forEach((raw, index) => {
      const peer = Object.freeze(parsePeer(raw, `peers[${index}]`));
      if (namesNoProvider(peer)) withoutProvider.push({ nodeId: peer.nodeId, raw });
      else peers.push(peer);
    });
    return { peers: Object.freeze(peers), withoutProvider };
  }
}
