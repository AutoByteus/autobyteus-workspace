import type { IncomingHttpHeaders } from "node:http";
import type { Socket } from "node:net";
import { PEER_SIGNATURE_HEADER } from "../../node-access/domain/credential-verification.js";
import type { ClientIdentity } from "../../node-access/domain/client-identity.js";
import type { PeerGateway, PeerGatewayResponse } from "../channel/peer-gateway.js";
import { parseExtensionMessageRequest, parseExtensionStreamRequest } from "../channel/peer-request-parsers.js";
import { streamAcceptedText, type CarrierTarget, type StreamDecision } from "../channel/stream-carrier/carrier-messages.js";
import type { StreamCarrier, StreamConnection } from "../channel/stream-carrier/stream-carrier.js";
import { isOwnUserNode, type PeerNode } from "../domain/peer-node.js";
import { REMOTE_REFUSAL } from "../domain/remote-refusals.js";
import { EXTENSION_MESSAGE_MAX_BYTES } from "../domain/remote-requests.js";
import type { NodeKey } from "../pairing/node-key.js";

/** What an extension answers to a stream from an own node: the socket it joins, or its refusal. */
export type ExtensionStreamAnswer =
  | Readonly<{ output: unknown; to: CarrierTarget; joined?(connection: StreamConnection): void }>
  | Readonly<{ refused: unknown }>;

/** This node's extensions, as calls from own nodes reach them; a call that cannot reach one throws with its `code`. */
export type ExtensionsFromOwnNodes = Readonly<{
  usable(extensionId: string): Promise<void>;
  askFromOwnNode(extensionId: string, from: Readonly<{ nodeId: string; name: string }>, input: unknown): Promise<unknown>;
  openFromOwnNode(extensionId: string, from: Readonly<{ nodeId: string; name: string }>, input: unknown): Promise<ExtensionStreamAnswer>;
}>;

/** An extension stream's upgrade request, not yet answered. */
export type IncomingExtensionStream = Readonly<{
  method: string;
  url: string;
  headers: IncomingHttpHeaders;
  /** Gives up the raw connection; `null` when it cannot go to another process (it came by this node's own TLS port). */
  handOver: (() => Socket) | null;
}>;

/** The codes of a refusal an extension's own state gives. */
const EXTENSION_CODES = new Set(["EXTENSION_NOT_INSTALLED", "EXTENSION_OFF", "EXTENSION_BUSY"]);

type Refusal = Readonly<{ accepted: false; code: string; message: string }>;
const refusal = (code: string, message: string): Refusal => Object.freeze({ accepted: false as const, code, message });
const NOT_OWN = refusal(REMOTE_REFUSAL.NOT_AN_OWN_NODE, "Only this person's own computers reach an extension here.");
const refusalOf = (error: unknown): Refusal => {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && EXTENSION_CODES.has(code)
    ? refusal(code, (error as Error).message)
    : refusal("EXTENSION_FAILED", "The extension could not answer.");
};

const refOf = (peer: PeerNode) => Object.freeze({ nodeId: peer.nodeId, name: peer.name });

/**
 * Whether a call from a peer reaches an extension of this node (autobyteus-834 DS-002): the gateway's admission, an own
 * node, the extension on. A question is answered here; a stream's raw connection goes to the carrier, which does the
 * upgrade and carries it. Who the caller is stays the gate's and `PeerGateway`'s.
 */
export class ExtensionChannelReceiver {
  constructor(private readonly dependencies: Readonly<{
    gateway: Pick<PeerGateway, "admit">;
    carrier: Pick<StreamCarrier, "certificate" | "accept">;
    nodeKey: Pick<NodeKey, "sign">;
    /** `null` while this host has no extensions. */
    extensions(): ExtensionsFromOwnNodes | null;
  }>) {}

  message(body: unknown, caller: ClientIdentity | null): Promise<PeerGatewayResponse<unknown>> {
    return this.dependencies.gateway.admit(body, caller, parseExtensionMessageRequest, async (request, peer) => {
      if (!isOwnUserNode(peer)) return NOT_OWN;
      const extensions = this.dependencies.extensions();
      if (!extensions) return refusal("EXTENSION_NOT_INSTALLED", "This node has no extensions.");
      try {
        const output = await extensions.askFromOwnNode(request.extensionId, refOf(peer), request.input) ?? null;
        if (Buffer.byteLength(JSON.stringify(output)) > EXTENSION_MESSAGE_MAX_BYTES) {
          return refusal("EXTENSION_FAILED", "The extension's answer is over 64 KB.");
        }
        return { accepted: true as const, output };
      } catch (error) {
        return refusalOf(error);
      }
    });
  }

  /** The answer to send instead of the upgrade, or `null` when the connection went to the carrier. */
  async acceptStream(query: unknown, caller: ClientIdentity | null, incoming: IncomingExtensionStream): Promise<Readonly<{ status: number; answer: unknown }> | null> {
    const admitted = await this.dependencies.gateway.admit(query, caller, parseExtensionStreamRequest, async (request, peer) => {
      if (!isOwnUserNode(peer)) return NOT_OWN;
      const extensions = this.dependencies.extensions();
      if (!extensions) return refusal("EXTENSION_NOT_INSTALLED", "This node has no extensions.");
      try {
        await extensions.usable(request.extensionId);
      } catch (error) {
        return refusalOf(error);
      }
      return { accepted: true as const, request, peer, extensions };
    });
    if (admitted.status !== 200 || !admitted.answer.accepted || !("request" in admitted.answer)) {
      return { status: admitted.status === 200 ? 403 : admitted.status, answer: admitted.answer };
    }
    const { request, peer, extensions, nodeId } = admitted.answer;
    const signature = incoming.headers[PEER_SIGNATURE_HEADER];
    if (!incoming.handOver || typeof signature !== "string") {
      return { status: 403, answer: { ...refusal("EXTENSION_FAILED", "A stream cannot be taken on this connection."), nodeId } };
    }
    const certificate = await this.dependencies.carrier.certificate();
    const frame = { accepted: true as const, nodeId, certificate,
      signature: await this.dependencies.nodeKey.sign(streamAcceptedText(signature, certificate)) };
    let joined: ((connection: StreamConnection) => void) | undefined;
    await this.dependencies.carrier.accept({ peerNodeId: peer.nodeId, extensionId: request.extensionId }, {
      method: incoming.method, url: incoming.url, headers: incoming.headers, socket: incoming.handOver(), frame, pinned: request.certificate,
      decide: async (input): Promise<StreamDecision> => {
        const answer = await extensions.openFromOwnNode(request.extensionId, refOf(peer), input);
        if ("refused" in answer) return { accepted: false, output: answer.refused };
        joined = answer.joined?.bind(answer);
        return { accepted: true, output: answer.output, to: answer.to };
      },
      joined: (connection) => joined?.(connection),
    });
    return null;
  }
}
