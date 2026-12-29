/**
 * What a peer record says (contract §1): `own` (your node: paired by the app that controls both, or a node your app
 * controls) or `teammate` (peer only; the pair alone does not say whose node it is). Never grants control.
 */
export type PeerRelation = "own" | "teammate";

/**
 * A node paired with this node (DEC-101; autobyteus-661 contract §1). `nodeId` is the peer's node ID; `name` is this
 * owner's label for it (unique here, the value agents pass as `node`, shown in headers); `address` is where this node
 * reaches it; `machine` and `account` are the private network's stable machine ID and the account that added it, and
 * `provider` the network provider extension they belong to (all three `null` when paired by plain address); `relation` is whose node it is (`null` for a pair made before node keys);
 * `computer` marks the node of a computer this node created (autobyteus-739).
 * `paired`: this node holds the peer's public node key. A pair made before node keys has none: it shows "Pair again"
 * and its requests are refused until it pairs again. The key itself never leaves `PeerDirectory`.
 * `<data>/remote-collaboration/peers.json` holds them (owner: `PeerDirectory`).
 */
export type PeerNode = Readonly<{
  nodeId: string;
  name: string;
  address: string;
  machine: string | null;
  account: string | null;
  provider: string | null;
  relation: PeerRelation | null;
  computer: boolean;
  addedAt: string;
  paired: boolean;
}>;

/**
 * autobyteus-834: one of this owner's own computers: paired with a key, the owner's (not a teammate's) and not a
 * computer made for agents. The one rule for what may reach an extension here and for files shared by reference.
 */
export const isOwnUserNode = (peer: PeerNode): boolean => peer.paired && peer.relation === "own" && !peer.computer;
