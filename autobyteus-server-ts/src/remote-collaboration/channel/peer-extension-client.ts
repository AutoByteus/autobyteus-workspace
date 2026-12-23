import { PEER_SIGNATURE_HEADER } from "../../node-access/domain/credential-verification.js";
import { isOwnUserNode, type PeerNode } from "../domain/peer-node.js";
import { REMOTE_REFUSAL } from "../domain/remote-refusals.js";
import { EXTENSION_MESSAGE_MAX_BYTES, REMOTE_EXTENSION_MESSAGES_PATH, REMOTE_EXTENSION_STREAMS_PATH } from "../domain/remote-requests.js";
import { fetchOptionsOf, type PeerConnector } from "./peer-connector.js";
import type { PeerRequestSigner } from "./peer-request-signer.js";
import type { CarrierTarget, StreamOpenFailure } from "./stream-carrier/carrier-messages.js";
import type { StreamCarrier, StreamConnection } from "./stream-carrier/stream-carrier.js";

/** A question is answered within 5 s and a stream opened within 15 s, whatever happens (contract 5). */
export const EXTENSION_ASK_TIMEOUT_MS = 5_000;
export const EXTENSION_OPEN_TIMEOUT_MS = 15_000;

/** Why a call did not reach the extension there, in the contract's words. */
export type ExtensionCallReason = "notOwnNode" | "unreachable" | "notInstalled" | "off" | "refused" | "failed";

export type OwnNodeRef = Readonly<{ nodeId: string; name: string }>;
export type ExtensionAskResult = Readonly<{ ok: true; output: unknown }> | Readonly<{ ok: false; reason: ExtensionCallReason }>;
export type ExtensionOpenResult =
  | Readonly<{ ok: true; output: unknown; connection: StreamConnection }>
  | Readonly<{ ok: false; reason: ExtensionCallReason; output?: unknown }>;

/** The same extension on the owner's other nodes, as one extension sees them. */
export type OwnExtensionNodes = Readonly<{
  list(): Promise<OwnNodeRef[]>;
  ask(nodeId: string, input: unknown): Promise<ExtensionAskResult>;
  open(nodeId: string, input: unknown, to: CarrierTarget): Promise<ExtensionOpenResult>;
}>;

export type PeerExtensionClientDependencies = Readonly<{
  peers: Readonly<{
    list(): Promise<readonly PeerNode[]>;
    findByNodeId(nodeId: string): Promise<PeerNode | null>;
    peerKey(nodeId: string): Promise<Readonly<{ publicKey: string | null }> | null>;
  }>;
  signer: Pick<PeerRequestSigner, "headers">;
  connector: Pick<PeerConnector, "target">;
  carrier: Pick<StreamCarrier, "certificate" | "open">;
  ownNodeId(): Promise<string>;
  fetch?: typeof fetch;
}>;

/** The reason a node's refusal means; a part that is being updated answers as unreachable. */
const reasonOf = (status: number, body: unknown): ExtensionCallReason => {
  // Its gate does not take this node's signature just now: this node's clock is behind that node's start or five minutes
  // off, or it could not read its peers. These pass, so the caller tries again (REQ-005). Unpairing removes the record on
  // both nodes, and this node's own list then answers `notOwnNode`.
  if (status === 401) return "unreachable";
  // An older AutoByteus has no such route.
  if (status === 404) return "notInstalled";
  switch ((body as { code?: unknown } | null)?.code) {
    case REMOTE_REFUSAL.NOT_AN_OWN_NODE:
    case REMOTE_REFUSAL.PEER_NOT_REGISTERED: return "notOwnNode";
    case "EXTENSION_NOT_INSTALLED": return "notInstalled";
    case "EXTENSION_OFF": return "off";
    case "EXTENSION_BUSY": return "unreachable";
    default: return status === 502 || status === 504 ? "unreachable" : "failed";
  }
};

const jsonOf = (text: string): unknown => {
  try { return JSON.parse(text) as unknown; } catch { return null; }
};

const within = <T>(promise: Promise<T>, timeoutMs: number, late: T): Promise<T> => new Promise((resolve) => {
  const timer = setTimeout(() => resolve(late), timeoutMs);
  timer.unref?.();
  void promise.then(resolve).finally(() => clearTimeout(timer));
});

/**
 * Which of the owner's nodes an extension may reach, and how an outcome is named (autobyteus-834 DS-002). It holds
 * nothing: the route is `PeerConnector`'s, the signature `PeerRequestSigner`'s, the encryption and the bytes
 * `StreamCarrier`'s. `forExtension` binds the id, so a part cannot name another extension.
 */
export class PeerExtensionClient {
  constructor(private readonly dependencies: PeerExtensionClientDependencies) {}

  forExtension(extensionId: string): OwnExtensionNodes {
    return Object.freeze({
      list: () => this.list(),
      ask: (nodeId: string, input: unknown) => within(this.ask(extensionId, nodeId, input), EXTENSION_ASK_TIMEOUT_MS,
        { ok: false, reason: "unreachable" } as const),
      open: (nodeId: string, input: unknown, to: CarrierTarget) => this.openWithin(extensionId, nodeId, input, to),
    });
  }

  private async list(): Promise<OwnNodeRef[]> {
    return (await this.dependencies.peers.list()).filter(isOwnUserNode).map((peer) => ({ nodeId: peer.nodeId, name: peer.name }));
  }

  private async ownPeer(nodeId: string): Promise<PeerNode | null> {
    const peer = await this.dependencies.peers.findByNodeId(nodeId);
    return peer && isOwnUserNode(peer) ? peer : null;
  }

  private async ask(extensionId: string, nodeId: string, input: unknown): Promise<ExtensionAskResult> {
    try {
      const peer = await this.ownPeer(nodeId);
      if (!peer) return { ok: false, reason: "notOwnNode" };
      const fromNodeId = await this.dependencies.ownNodeId();
      const body = JSON.stringify({ fromNodeId, toNodeId: peer.nodeId, extensionId, input: input ?? null });
      if (Buffer.byteLength(body) > EXTENSION_MESSAGE_MAX_BYTES + 1024) return this.failed(extensionId, "a question over 64 KB");
      const target = await this.dependencies.connector.target(peer, REMOTE_EXTENSION_MESSAGES_PATH);
      if (target.kind === "unavailable") return { ok: false, reason: "unreachable" };
      const headers = { "content-type": "application/json",
        ...await this.dependencies.signer.headers({ method: "POST", pathWithQuery: target.pathWithQuery, fromNodeId, toNodeId: peer.nodeId, body }) };
      let response: Response;
      let text: string;
      try {
        response = await (this.dependencies.fetch ?? fetch)(target.url.toString(),
          { ...fetchOptionsOf(target), method: "POST", headers, body, signal: AbortSignal.timeout(EXTENSION_ASK_TIMEOUT_MS) });
        text = await response.text();
      } catch {
        return { ok: false, reason: "unreachable" };
      }
      const answer = jsonOf(text) as { accepted?: unknown; nodeId?: unknown; output?: unknown } | null;
      if (!response.ok || answer?.accepted !== true) return { ok: false, reason: reasonOf(response.status, answer) };
      if (answer.nodeId !== peer.nodeId) return this.failed(extensionId, "another node answered at the peer's address");
      return { ok: true, output: answer.output };
    } catch (error) {
      return this.failed(extensionId, error instanceof Error ? error.message : String(error));
    }
  }

  private async openWithin(extensionId: string, nodeId: string, input: unknown, to: CarrierTarget): Promise<ExtensionOpenResult> {
    const opening = this.open(extensionId, nodeId, input, to);
    const late = Object.freeze({ ok: false, reason: "unreachable" } as const);
    const result = await within<ExtensionOpenResult>(opening, EXTENSION_OPEN_TIMEOUT_MS, late);
    // A stream that opens after its caller was told otherwise is not left open.
    if (result === late) void opening.then((opened) => { if (opened.ok) opened.connection.end(); });
    return result;
  }

  private async open(extensionId: string, nodeId: string, input: unknown, to: CarrierTarget): Promise<ExtensionOpenResult> {
    try {
      if (typeof to?.socketPath !== "string" || !to.socketPath || (to.firstLine !== undefined && /[\r\n]/.test(to.firstLine))) {
        return this.failed(extensionId, "no local socket to join");
      }
      const peer = await this.ownPeer(nodeId);
      const key = peer ? await this.dependencies.peers.peerKey(nodeId) : null;
      if (!peer || !key?.publicKey) return { ok: false, reason: "notOwnNode" };
      const fromNodeId = await this.dependencies.ownNodeId();
      const query = new URLSearchParams({ fromNodeId, toNodeId: peer.nodeId, extensionId, certificate: await this.dependencies.carrier.certificate() });
      const target = await this.dependencies.connector.target(peer, `${REMOTE_EXTENSION_STREAMS_PATH}?${query}`, { webSocket: true });
      if (target.kind === "unavailable") return { ok: false, reason: "unreachable" };
      const headers = await this.dependencies.signer.headers({ method: "GET", pathWithQuery: target.pathWithQuery, fromNodeId, toNodeId: peer.nodeId, body: null });
      const opened = await this.dependencies.carrier.open({ peerNodeId: peer.nodeId, extensionId }, {
        url: target.url.toString(), headers, signature: headers[PEER_SIGNATURE_HEADER]!, peerKey: key.publicKey,
        input: input ?? null, to: { socketPath: to.socketPath, ...(to.firstLine === undefined ? {} : { firstLine: to.firstLine }) },
        ...(target.kind === "relayed" ? { relay: target.relay } : {}),
      });
      return opened.ok ? opened : this.notOpened(extensionId, opened);
    } catch (error) {
      return this.failed(extensionId, error instanceof Error ? error.message : String(error));
    }
  }

  private notOpened(extensionId: string, failure: StreamOpenFailure): ExtensionOpenResult {
    switch (failure.kind) {
      case "answered": return { ok: false, reason: reasonOf(failure.status, jsonOf(failure.body)) };
      case "unreachable": return { ok: false, reason: "unreachable" };
      case "refused": return { ok: false, reason: "refused", output: failure.output };
      case "failed": return this.failed(extensionId, failure.detail);
    }
  }

  /** `failed` is anything else: the log has the detail, which never holds what was asked. */
  private failed(extensionId: string, detail: string): Readonly<{ ok: false; reason: "failed" }> {
    console.warn(`EXTENSION_CHANNEL_FAILED: ${extensionId}: ${detail}`);
    return { ok: false, reason: "failed" };
  }
}
