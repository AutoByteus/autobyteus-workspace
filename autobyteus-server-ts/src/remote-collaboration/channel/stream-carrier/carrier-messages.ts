/**
 * The messages between a node and its carrier process (autobyteus-834, design part 3). The node decides who may open or
 * accept a stream; the carrier only carries it. Type imports and plain functions: the carrier is a process of its own.
 */
import type { IncomingHttpHeaders } from "node:http";

/** The local socket a stream is joined to, and the line written to it first. */
export type CarrierTarget = Readonly<{ socketPath: string; firstLine?: string }>;

/** The network provider's relay, for a peer that is reached through it. */
export type CarrierRelay = Readonly<{ port: number; credential: string }>;

/** The accepter's first frame, before any encrypted byte. */
export type StreamAcceptedFrame = Readonly<{ accepted: true; nodeId: string; certificate: string; signature: string }>;

/** What the accepting node's key signs: the request it accepted and the certificate its carrier will present. */
export const streamAcceptedText = (requestSignature: string, certificate: string): string =>
  ["extension-stream-accepted", requestSignature, certificate].join("\n");

/** The largest opening line and answer line, in bytes. */
export const STREAM_OPENING_MAX_BYTES = 64 * 1024;

export type StreamDecision =
  | Readonly<{ accepted: true; output: unknown; to: CarrierTarget }>
  | Readonly<{ accepted: false; output: unknown }>;

export type StreamOpening = Readonly<{
  /** The signed WebSocket URL, its query naming this carrier's certificate. */
  url: string;
  headers: Readonly<Record<string, string>>;
  /** The request signature the headers carry: the accepter signs it back. */
  signature: string;
  /** The peer's node key, public half (base64 SPKI DER), as its record keeps it. */
  peerKey: string;
  input: unknown;
  to: CarrierTarget;
  relay?: CarrierRelay;
}>;

export type NodeToCarrier =
  | Readonly<{ type: "open"; stream: number }> & StreamOpening
  /** Sent with the raw socket of the admitted request, before the upgrade is answered. */
  | Readonly<{ type: "accept"; stream: number; method: string; url: string; headers: IncomingHttpHeaders; frame: StreamAcceptedFrame; pinned: string }>
  | Readonly<{ type: "decision"; stream: number; decision: StreamDecision }>
  | Readonly<{ type: "end"; stream: number; why: string }>;

/** Why a stream was not opened: an HTTP answer before the upgrade, the other part's refusal, or a failure here. */
export type StreamOpenFailure =
  | Readonly<{ kind: "answered"; status: number; body: string }>
  | Readonly<{ kind: "unreachable"; detail: string }>
  | Readonly<{ kind: "refused"; output: unknown }>
  | Readonly<{ kind: "failed"; detail: string }>;

export type CarrierToNode =
  | Readonly<{ type: "ready"; certificate: string }>
  | Readonly<{ type: "opened"; stream: number; result: Readonly<{ ok: true; output: unknown }> | Readonly<{ ok: false }> & StreamOpenFailure }>
  /** An accepted stream's opening line: the node answers with `decision`. */
  | Readonly<{ type: "opening"; stream: number; input: unknown }>
  | Readonly<{ type: "joined"; stream: number }>
  | Readonly<{ type: "ended"; stream: number; why: string }>;
