import type { FastifyInstance, FastifyRequest } from "fastify";
import type { ClientIdentity } from "../../node-access/domain/client-identity.js";
import { getClientIdentity, getPrivateNetworkCaller, registerOpenSocket } from "../security/node-access-gate.js";
import type { RemoteCollaborationServices } from "../../remote-collaboration/remote-collaboration-services.js";
import type { PeerGatewayResponse } from "../../remote-collaboration/channel/peer-gateway.js";
import type { PairingResponse } from "../../remote-collaboration/pairing/peer-pairing.js";
import type { RunAgentObservation } from "../../agent-collaboration/execution/remote/run-agent-access.js";
import { TRANSFERRED_FILE_PIECE_MAX_BYTES } from "../../agent-collaboration/execution/remote/transferred-files.js";
import type { ProviderRelayPeerHandler } from "../../credential-proxy/provider-relay-peer/provider-relay-peer-handler.js";
import { RELAYED_BODY_MAX_BYTES } from "../../credential-proxy/provider-relays/provider-relay-peer-forwarder.js";
import { EXTENSION_MESSAGE_MAX_BYTES } from "../../remote-collaboration/domain/remote-requests.js";


/**
 * The provider path and query of a relayed call, from the raw URL: what follows `/provider-relays/<relay>/<kind>`, with
 * the peer envelope's `fromNodeId`/`toNodeId` removed (the provider never sees them).
 */
const relayedProviderPath = (rawUrl: string): string => {
  const match = /\/provider-relays\/[^/?#]+\/[^/?#]+(\/[^?#]*)?(?:\?([^#]*))?/.exec(rawUrl);
  const path = match?.[1] || "/";
  const query = new URLSearchParams(match?.[2] ?? "");
  query.delete("fromNodeId");
  query.delete("toNodeId");
  const rest = query.toString();
  return rest ? `${path}?${rest}` : path;
};

type PeerSocket = Readonly<{
  send(payload: string): void;
  close(code?: number, reason?: string): void;
  once(event: "message", listener: (data: Buffer) => void): void;
  on(event: "close" | "error", listener: (...args: unknown[]) => void): void;
}>;

/**
 * The inter-node routes (`/rest/remote/*`): an HTTP binding of the peer gateway and of the pairing messages only. The
 * node access gate admitted a paired peer by its node-key signature (`pair`, `pair-accepted`, `pair-rejected` are
 * exempt); every other rule lives behind the gateway and `PeerPairing`. Registered by the studio with its remote collaboration (autobyteus-500 FU-011); a host without one has
 * no such routes.
 *
 * autobyteus-739 DS-009: every request a paired peer makes on these routes is reported to `notePeerActivity` with the
 * peer's node ID (a computer's node calling keeps its computer in use). The hook lives in a child scope that holds only
 * these routes, runs after the gate's request hooks, and never waits for or fails the request.
 */
export async function registerRemoteCollaborationRoutes(
  app: FastifyInstance,
  remote: RemoteCollaborationServices,
  providerRelays: Pick<ProviderRelayPeerHandler, "handle">,
  notePeerActivity: (nodeId: string) => void,
): Promise<void> {
  await app.register(async (remoteScope) => {
    remoteScope.addHook("preHandler", async (request) => {
      const caller = getClientIdentity(request);
      if (caller?.kind !== "peer") return;
      try { notePeerActivity(caller.nodeId); } catch { /* observing only: a failure here never fails the request */ }
    });
    await registerRemoteRoutes(remoteScope, remote, providerRelays);
  });
}

async function registerRemoteRoutes(
  app: FastifyInstance,
  remote: RemoteCollaborationServices,
  providerRelays: Pick<ProviderRelayPeerHandler, "handle">,
): Promise<void> {
  const send = (reply: { code(status: number): { send(payload: unknown): unknown } }, response: PeerGatewayResponse<unknown>) =>
    reply.code(response.status).send(response.answer);
  type Gateway = RemoteCollaborationServices["gateway"];
  const post = (path: string, handle: (gateway: Gateway, body: unknown, caller: ClientIdentity | null) => Promise<PeerGatewayResponse<unknown>>) =>
    app.post(path, async (request: FastifyRequest, reply) => send(reply, await handle(remote.gateway, request.body, getClientIdentity(request))));

  post("/remote/delegated-runs", (gateway, body, caller) => gateway.startDelegatedRun(body, caller));
  post("/remote/messages", (gateway, body, caller) => gateway.deliverMessage(body, caller));
  post("/remote/availability", (gateway, body, caller) => gateway.checkAvailability(body, caller));
  post("/remote/available-agents", (gateway, body, caller) => gateway.listAvailableAgents(body, caller));
  // autobyteus-771 DEC-017: what this node can run now (another node's list_available_agent_runtimes and delegation card).
  post("/remote/available-agent-runtimes", (gateway, body, caller) => gateway.listAvailableAgentRuntimes(body, caller));
  // autobyteus-492: a message to a running agent by its run ID only, and the running runs a person started.
  post("/remote/run-messages", (gateway, body, caller) => gateway.deliverRunMessage(body, caller));
  post("/remote/running-agents", (gateway, body, caller) => gateway.listRunningAgents(body, caller));
  // autobyteus-278: what a peer's owner reads and drives on this node, for runs its delegation started.
  post("/remote/run-summaries", (gateway, body, caller) => gateway.runSummaries(body, caller));
  post("/remote/owner-commands", (gateway, body, caller) => gateway.ownerCommand(body, caller));
  // autobyteus-591: the delegating node's Task state of a run its delegation started (closed: stopped before the answer).
  post("/remote/delegated-run-states", (gateway, body, caller) => gateway.deliveredRunState(body, caller));
  // org-teams-follow-definition FU-003: a Team run this node's delegation started on the caller changed its members there.
  post("/remote/peer-run-members", (gateway, body, caller) => gateway.peerRunMembers(body, caller));
  // autobyteus-834: a question of an extension on an own node to the same extension here.
  app.post("/remote/extension-messages", { bodyLimit: 2 * EXTENSION_MESSAGE_MAX_BYTES },
    async (request: FastifyRequest, reply) => send(reply, await remote.extensionChannel.message(request.body, getClientIdentity(request))));
  // autobyteus-461 SR-088: one agent's own stream snapshot (its frames come on `run-observations`, opened for the agent).
  post("/remote/agent-stream-snapshot", (gateway, body, caller) => gateway.agentStreamSnapshot(body, caller));
  // autobyteus-587: files sent with a message or delegation, uploaded before it (RFC-001 § 6).
  post("/remote/received-files/status", (gateway, body, caller) => gateway.receivedFilesStatus(body, caller));
  // A piece is raw bytes; its parser and body limit live in this scope only (other routes keep refusing an octet-stream
  // body). The gate hashes the body as it arrives and checks it against the signature before the handler runs (NA-9).
  await app.register(async (pieceScope) => {
    pieceScope.addContentTypeParser("application/octet-stream", { parseAs: "buffer" }, (_request, body, done) => done(null, body));
    pieceScope.put<{ Params: { sha256: string }; Querystring: Record<string, string | undefined>; Body: Buffer | undefined }>(
      "/remote/received-files/:sha256",
      { bodyLimit: TRANSFERRED_FILE_PIECE_MAX_BYTES },
      async (request, reply) => send(reply, await remote.gateway.receivedFilePiece({
        fromNodeId: request.query.fromNodeId, toNodeId: request.query.toNodeId, sha256: request.params.sha256,
        offset: request.query.offset, size: request.query.size, bytes: request.body ?? Buffer.alloc(0),
      }, getClientIdentity(request))),
    );
  });

  // autobyteus-581 C4: a relayed peer's provider call. Any body type is read whole as raw bytes in this scope only, so
  // the gate hashes it against the signature before the handler runs (NA-9); the reply streams back, marked.
  await app.register(async (relayScope) => {
    relayScope.removeAllContentTypeParsers();
    relayScope.addContentTypeParser("*", { parseAs: "buffer" }, (_request, body, done) => done(null, body));
    relayScope.route<{ Params: { relayId: string; kind: string; "*": string }; Querystring: Record<string, string | undefined> }>({
      method: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      url: "/remote/provider-relays/:relayId/:kind/*",
      bodyLimit: RELAYED_BODY_MAX_BYTES,
      handler: async (request, reply) => {
        const caller = getClientIdentity(request);
        if (caller?.kind !== "peer") return reply.code(403).send({ code: "NODE_ROUTE_NOT_PERMITTED", message: "Peers only." });
        const answer = await providerRelays.handle({
          peerNodeId: caller.nodeId,
          relayId: request.params.relayId,
          relayCredentialKind: request.params.kind,
          method: request.method,
          rawPathAndQuery: relayedProviderPath(request.raw.url ?? ""),
          headers: request.headers,
          body: Buffer.isBuffer(request.body) ? request.body : null,
        });
        return reply.code(answer.status).headers(answer.headers).send(answer.body ?? "");
      },
    });
  });

  // autobyteus-661 contract §2: the pairing messages. `pair`, `pair-accepted` and `pair-rejected` are exempt (the asker
  // is not a peer yet; a grant or this node's outstanding request decides); `pair-confirm` and `unpaired` are signed.
  // A connection over the private network carries its caller (provider, machine, account), which the pair keeps in its record.
  const callerOf = (request: FastifyRequest) => {
    const caller = getPrivateNetworkCaller(request);
    return caller ? { provider: caller.provider, machine: caller.machine, account: caller.account } : null;
  };
  const pairing = (path: string, handle: (request: FastifyRequest) => Promise<PairingResponse> | PairingResponse) =>
    app.post(path, async (request: FastifyRequest, reply) => {
      const response = await handle(request);
      return reply.code(response.status).send(response.answer);
    });
  pairing("/remote/pair", (request) => remote.pairing.receivePair(request.body, callerOf(request)));
  pairing("/remote/pair-accepted", (request) => remote.pairing.receivePairAccepted(request.body, callerOf(request)));
  pairing("/remote/pair-rejected", (request) => remote.pairing.receivePairRejected(request.body));
  pairing("/remote/pair-confirm", (request) => remote.pairing.receivePairConfirm(request.body, getClientIdentity(request)));
  pairing("/remote/unpaired", (request) => remote.pairing.receiveUnpaired(getClientIdentity(request)));

  /**
   * autobyteus-834: a stream to an extension here. Nothing of it passes through this process: once admitted, the raw
   * connection goes to the carrier before the upgrade is answered, and the carrier answers it. @fastify/websocket would
   * upgrade in the handler, so the connection is taken in the `preHandler`; an HTTP answer there refuses it.
   */
  app.get("/remote/extension-streams", {
    websocket: true,
    preHandler: async (request: FastifyRequest, reply) => {
      const socket = request.raw.socket;
      const refused = await remote.extensionChannel.acceptStream(request.query, getClientIdentity(request), {
        method: request.raw.method!, url: request.raw.url!, headers: request.raw.headers,
        // A connection of this node's own TLS port cannot be handed over; peers never come that way.
        handOver: (socket as { encrypted?: boolean }).encrypted ? null : () => {
          reply.hijack();
          reply.raw.detachSocket(socket);
          socket.removeAllListeners("error");
          socket.on("error", () => undefined);
          return socket;
        },
      });
      if (refused) return reply.code(refused.status).send(refused.answer);
    },
  }, () => undefined);

  /**
   * autobyteus-278: a run's live output for the peer that started it. The peer's first frame is the envelope with
   * `targetRoot`; this node answers `{nodeId}` and then `{agentRunId, message}` frames, or a refusal and closes.
   * There is no reconnect: either side closing ends it.
   */
  app.get("/remote/run-observations", { websocket: true }, (connection: unknown, request: FastifyRequest) => {
    const socket = ((connection as { socket?: unknown }).socket ?? connection) as PeerSocket;
    let observation: RunAgentObservation | null = null;
    let closed = false;
    // Registered under the peer's identity, so removing the peer closes it (NA-11).
    const unregister = registerOpenSocket(request, socket);
    socket.on("close", () => {
      closed = true;
      unregister();
      observation?.close();
      observation = null;
    });
    socket.on("error", () => undefined);
    socket.once("message", (data) => {
      let body: unknown;
      try { body = JSON.parse(data.toString()); } catch { body = null; }
      // The opening `{nodeId}` is always the first frame (N-401): a run that is live when observed can produce a frame
      // while it is being subscribed, before the gateway answers; such frames wait here and follow the opening in order.
      let held: unknown[] | null = [];
      const sink = Object.freeze({
        send: (frame: unknown) => {
          if (closed) return;
          if (held) held.push(frame);
          else socket.send(JSON.stringify(frame));
        },
        close: () => { if (!closed) socket.close(1000); },
      });
      void remote.gateway.openRunObservation(body, getClientIdentity(request), sink).then((response) => {
        const answer = response.answer;
        if (!answer.accepted || !("observation" in answer)) {
          socket.send(JSON.stringify(answer));
          socket.close(1000);
          return;
        }
        if (closed) { answer.observation.close(); return; }
        observation = answer.observation;
        socket.send(JSON.stringify({ nodeId: answer.nodeId }));
        const waiting = held ?? [];
        held = null;
        waiting.forEach((frame) => socket.send(JSON.stringify(frame)));
      }, () => socket.close(1011));
    });
  });
}
