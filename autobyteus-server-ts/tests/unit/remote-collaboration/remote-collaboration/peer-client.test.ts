import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { PeerClient } from "../../../../src/remote-collaboration/channel/peer-client.js";
import { NodeKeyPeerVerifier } from "../../../../src/remote-collaboration/channel/node-key-peer-verifier.js";
import type { PeerNode } from "../../../../src/remote-collaboration/domain/peer-node.js";
import { plainAddressPeerKey, testConnector, testNodeKey, testSigner } from "../../../helpers/peer-node-keys.js";

/** Design § Contract Between Nodes / § Ownership Map `PeerClient` (QR-102, REQ-109, REQ-113, AR-004). */

const SELF = "srv_self_node_000000000000000000000000";
const PEER: PeerNode = { nodeId: "srv_peer_node_000000000000000000000000", name: "docker", address: "http://peer:29700", addedAt: "2026-10-20T09:00:00.000Z", paired: true, machine: null, account: null, provider: null, relation: "own" as const, computer: false };

/** This node's key; the peer holds its public half (they paired by plain address). */
const SELF_KEY = testNodeKey();
/** The peer's verifier, started before any request here is signed (a request dated before its start is refused). */
const PEER_VERIFIER = new NodeKeyPeerVerifier({ ownNodeId: async () => PEER.nodeId, peerKey: async (nodeId) => nodeId === SELF ? plainAddressPeerKey(SELF_KEY) : null });
const peerVerifier = () => PEER_VERIFIER;

const answer = (body: unknown, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

const client = (fetchImpl: (url: string, init: RequestInit) => Promise<ReturnType<typeof answer>>, options: { timeoutMs?: number } = {}) => {
  const fetch = vi.fn(fetchImpl);
  return {
    fetch,
    client: new PeerClient({
      peers: { findByName: async (name) => name === "docker" ? PEER : null, findByNodeId: async (nodeId) => nodeId === PEER.nodeId ? PEER : null },
      signer: testSigner(SELF_KEY), connector: testConnector(), ownNodeId: async () => SELF,
      timeoutMs: options.timeoutMs,
      fetch: fetch as never,
    }),
  };
};

const WORK = { text: "Publish the video draft.", task: { taskId: null, taskKey: null, projectId: null, title: "Publish the video draft." } };
const start = { nodeId: PEER.nodeId, address: "/publisher", delegatorAgentRunId: "agent_a1", delegatingRun: { kind: "agent" as const, runId: "agent_a1" }, work: WORK };
const message = {
  nodeId: PEER.nodeId, kind: "message" as const, messageId: "collabmsg_1", senderAgentRunId: "agent_a1", senderAddress: "/assistant",
  targetRoot: { kind: "agent" as const, runId: "publisher_7f3" }, targetAgentRunId: "publisher_7f3",
  content: "hi", messageType: "agent_message", createdAt: "2026-10-20T10:00:00.000Z", files: [] as { sha256: string; size: number; name: string }[],
};

describe("PeerClient", () => {
  it("NAS-20 sends the envelope and the request to the peer's pinned address, signed with this node's key (which the peer verifies), and returns the peer's run ID", async () => {
    const f = client(async () => answer({ accepted: true, nodeId: PEER.nodeId, kind: "agent", agentRunId: "publisher_7f3", launches: [] }));
    await expect(f.client.startDelegatedRun(start)).resolves.toEqual({ accepted: true, kind: "agent", agentRunId: "publisher_7f3", launches: [] });
    const [url, init] = f.fetch.mock.calls[0]!;
    expect(url).toBe("http://peer:29700/rest/remote/delegated-runs");
    expect(JSON.parse(String(init.body))).toEqual({ fromNodeId: SELF, toNodeId: PEER.nodeId, address: "/publisher", answerWithinMs: 40_000,
      delegator: { agentRunId: "agent_a1" }, delegatingRun: { kind: "agent", runId: "agent_a1" }, task: { text: "Publish the video draft.", title: "Publish the video draft.", taskKey: null, projectId: null, taskId: null } });
    const headers = init.headers as Record<string, string>;
    expect(headers["content-type"]).toBe("application/json");
    expect(headers).toMatchObject({ "x-autobyteus-peer-from": SELF, "x-autobyteus-peer-to": PEER.nodeId });
    expect(headers["x-autobyteus-peer-body-sha256"]).toBe(createHash("sha256").update(String(init.body)).digest("hex"));
    expect(headers["x-autobyteus-peer-signature"]).toMatch(/^[A-Za-z0-9_-]{86}$/);
    await expect(peerVerifier().verify({ method: "POST", pathWithQuery: "/rest/remote/delegated-runs", headers }))
      .resolves.toMatchObject({ ok: true, identity: { kind: "peer", nodeId: SELF } });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("sends the long caller window and keeps a transport margin on both sides", async () => {
    const f = client(async () => answer({ accepted: true, nodeId: PEER.nodeId, kind: "agent", agentRunId: "copy", launches: [] }));
    const timeout = vi.spyOn(AbortSignal, "timeout");
    try {
      await f.client.startDelegatedRun({ ...start, callBoundMs: 3_600_000 });
      expect(JSON.parse(String(f.fetch.mock.calls[0]![1].body)).answerWithinMs).toBe(3_580_000);
      expect(timeout).toHaveBeenCalledWith(3_590_000);
    } finally { timeout.mockRestore(); }
  });

  it("NAS-20 a peer at a gateway base path: the request goes to the base path and the signature covers the node route", async () => {
    const gatewayPeer: PeerNode = { ...PEER, address: "https://gateway.example.com/autobyteus" };
    const fetch = vi.fn(async () => answer({ accepted: true, nodeId: PEER.nodeId }));
    const gatewayClient = new PeerClient({
      peers: { findByName: async () => gatewayPeer, findByNodeId: async () => gatewayPeer },
      signer: testSigner(SELF_KEY), connector: testConnector(), ownNodeId: async () => SELF, fetch: fetch as never,
    });
    await expect(gatewayClient.checkAvailability(PEER.nodeId)).resolves.toEqual({ accepted: true });
    const [url, init] = fetch.mock.calls[0]! as unknown as [string, RequestInit];
    expect(url).toBe("https://gateway.example.com/autobyteus/rest/remote/availability");
    await expect(peerVerifier().verify({ method: "POST", pathWithQuery: "/rest/remote/availability", headers: init.headers as Record<string, string> }))
      .resolves.toMatchObject({ ok: true, identity: { kind: "peer", nodeId: SELF } });
  });

  it("NAS-23 refuses locally, sending nothing, when this node holds no key of the peer (paired before node keys: Pair again)", async () => {
    const f = client(async () => answer({ accepted: true, nodeId: PEER.nodeId }));
    const before: PeerNode = { ...PEER, paired: false, relation: null };
    const unpaired = new PeerClient({
      peers: { findByName: async () => before, findByNodeId: async () => before },
      signer: testSigner(SELF_KEY), connector: testConnector(), ownNodeId: async () => SELF, fetch: f.fetch as never,
    });
    await expect(unpaired.checkAvailability(PEER.nodeId)).resolves.toMatchObject({ accepted: false, code: "PEER_NOT_PAIRED" });
    expect(f.fetch).not.toHaveBeenCalled();
  });

  it("NAS-23 reads the peer's 401 (it holds no key of this node) as not paired", async () => {
    const f = client(async () => ({ ok: false, status: 401, json: async () => ({ code: "NODE_CREDENTIAL_INVALID" }) }) as never);
    await expect(f.client.checkAvailability(PEER.nodeId)).resolves.toMatchObject({ accepted: false, code: "PEER_NOT_PAIRED" });
  });

  it("NAS-36 reads a 401 from another node now at the peer's address as an identity mismatch, not as unpaired", async () => {
    const f = client(async (url) => url.endsWith("/rest/remote-access/status")
      ? answer({ nodeId: "srv_other_node_00000000000000000000000", status: "ok" })
      : ({ ok: false, status: 401, json: async () => ({ code: "NODE_CREDENTIAL_INVALID" }) }) as never);
    await expect(f.client.checkAvailability(PEER.nodeId)).resolves.toMatchObject({ accepted: false, code: "PEER_IDENTITY_MISMATCH" });
  });

  it("autobyteus-247 G-7: reads a started Team (its coordinator and members); an answer without the run it started is unreachable", async () => {
    const members = [{ address: "/studio/lead", agentRunId: "lead_1" }, { address: "/studio/writer", agentRunId: "writer_1" }];
    const team = client(async () => answer({ accepted: true, nodeId: PEER.nodeId, kind: "agent_team", teamRunId: "team_1", coordinatorAddress: "/studio/lead", members, launches: [] }));
    await expect(team.client.startDelegatedRun({ ...start, address: "/studio" })).resolves.toEqual({
      accepted: true, kind: "agent_team", teamRunId: "team_1", coordinatorAddress: "/studio/lead", members, launches: [] });
    for (const body of [
      { accepted: true, nodeId: PEER.nodeId, agentRunId: "publisher_7f3" },
      { accepted: true, nodeId: PEER.nodeId, kind: "agent_team", teamRunId: "team_1", coordinatorAddress: "/studio/other", members },
      { accepted: true, nodeId: PEER.nodeId, kind: "agent_team", teamRunId: "team_1", coordinatorAddress: "/studio/lead", members: [] },
    ]) {
      const f = client(async () => answer(body));
      await expect(f.client.startDelegatedRun(start)).resolves.toMatchObject({ accepted: false, code: "PEER_UNREACHABLE" });
    }
  });

  it("G-2: a message names the root that receives it on the peer", async () => {
    const f = client(async () => answer({ accepted: true, nodeId: PEER.nodeId, receiverAddress: "/studio/lead" }));
    await expect(f.client.deliverMessage({ ...message, targetRoot: { kind: "agent_team", runId: "team_1" }, targetAgentRunId: "lead_1" }))
      .resolves.toEqual({ accepted: true, receiverAddress: "/studio/lead" });
    const body = JSON.parse(String(f.fetch.mock.calls[0]![1].body));
    expect(body).toMatchObject({ kind: "message", targetRoot: { kind: "agent_team", runId: "team_1" }, target: { agentRunId: "lead_1" },
      sender: { agentRunId: message.senderAgentRunId, address: "/assistant" }, files: [] });
    expect("delegatingRun" in body).toBe(false);
  });

  describe("autobyteus-587: reference files (RFC-001 § 6)", () => {
    const SHA = "b".repeat(64);

    it("a message carries its files as the peer has them: {sha256, size, name}, or a file in a shared folder", async () => {
      const f = client(async () => answer({ accepted: true, nodeId: PEER.nodeId, receiverAddress: null }));
      const files = [{ sha256: SHA, size: 4, name: "brief.pdf" }, { sharedFolder: { nodeId: "srv_store", name: "projects" }, path: "a/plan.md", name: "plan.md" }];
      await f.client.deliverMessage({ ...message, files });
      expect(JSON.parse(String(f.fetch.mock.calls[0]![1].body)).files).toEqual(files);
    });

    it("status is read strictly: one entry per file asked, in order, with counts; anything else is unreachable", async () => {
      const files = [{ sha256: SHA, size: 4 }];
      const shared = [{ sharedFolder: { nodeId: "srv_store", name: "projects" }, path: "a/brief.pdf", size: 4 }];
      const good = client(async () => answer({ accepted: true, nodeId: PEER.nodeId, maxFileBytes: 2048,
        files: [{ sha256: SHA, receivedBytes: 2, complete: false }], sharedFiles: [true] }));
      await expect(good.client.receivedFilesStatus(PEER.nodeId, files, shared)).resolves.toEqual({ accepted: true, maxFileBytes: 2048,
        files: [{ sha256: SHA, receivedBytes: 2, complete: false }], sharedFiles: [true] });
      const [url, init] = good.fetch.mock.calls[0]!;
      expect(url).toBe("http://peer:29700/rest/remote/received-files/status");
      expect(JSON.parse(String(init.body))).toEqual({ fromNodeId: SELF, toNodeId: PEER.nodeId, files, sharedFiles: shared });
      const held = [{ sha256: SHA, receivedBytes: 0, complete: false }];
      for (const bad of [{ files: [], sharedFiles: [] }, { maxFileBytes: -1, files: held, sharedFiles: [] },
        { files: [{ sha256: "c".repeat(64), receivedBytes: 0, complete: false }], sharedFiles: [] },
        // One answer per shared file asked, each a yes or a no.
        { files: held }, { files: held, sharedFiles: [true] }, { files: held, sharedFiles: ["yes"] }]) {
        const malformed = client(async () => answer({ accepted: true, nodeId: PEER.nodeId, maxFileBytes: 1, ...bad }));
        await expect(malformed.client.receivedFilesStatus(PEER.nodeId, files, [])).resolves.toMatchObject({ accepted: false, code: "PEER_UNREACHABLE" });
      }
    });

    it("a piece is a signed PUT of raw bytes: the envelope, offset and size in the signed query, the body's hash in the signature", async () => {
      const f = client(async () => answer({ accepted: true, nodeId: PEER.nodeId, receivedBytes: 4, complete: true }));
      const bytes = Buffer.from("abcd");
      await expect(f.client.putReceivedFilePiece({ nodeId: PEER.nodeId, sha256: SHA, offset: 0, size: 4, bytes })).resolves.toEqual({ accepted: true, receivedBytes: 4, complete: true });
      const [url, init] = f.fetch.mock.calls[0]!;
      expect(url).toBe(`http://peer:29700/rest/remote/received-files/${SHA}?fromNodeId=${SELF}&toNodeId=${PEER.nodeId}&offset=0&size=4`);
      expect(init.method).toBe("PUT");
      const headers = init.headers as Record<string, string>;
      expect(headers["content-type"]).toBe("application/octet-stream");
      expect(Buffer.from(init.body as Uint8Array)).toEqual(bytes);
      expect(headers["x-autobyteus-peer-body-sha256"]).toBe(createHash("sha256").update(bytes).digest("hex"));
      await expect(peerVerifier().verify({ method: "PUT", pathWithQuery: new URL(url).pathname + new URL(url).search, headers }))
        .resolves.toMatchObject({ ok: true, identity: { kind: "peer", nodeId: SELF } });
      const malformed = client(async () => answer({ accepted: true, nodeId: PEER.nodeId, complete: "yes" }));
      await expect(malformed.client.putReceivedFilePiece({ nodeId: PEER.nodeId, sha256: SHA, offset: 0, size: 4, bytes }))
        .resolves.toMatchObject({ accepted: false, code: "PEER_UNREACHABLE" });
    });
  });

  it("autobyteus-261: availability and available agents send only the envelope to their routes", async () => {
    const f = client(async (url) => answer(url.endsWith("/available-agents") ? { accepted: true, nodeId: PEER.nodeId, agents: [] } : { accepted: true, nodeId: PEER.nodeId }));
    await expect(f.client.checkAvailability(PEER.nodeId)).resolves.toEqual({ accepted: true });
    await expect(f.client.listAvailableAgents(PEER.nodeId)).resolves.toEqual({ accepted: true, agents: [] });
    expect(f.fetch.mock.calls.map(([url, init]) => [url, JSON.parse(String(init.body))])).toEqual([
      ["http://peer:29700/rest/remote/availability", { fromNodeId: SELF, toNodeId: PEER.nodeId }],
      ["http://peer:29700/rest/remote/available-agents", { fromNodeId: SELF, toNodeId: PEER.nodeId }],
    ]);
  });

  it("autobyteus-261 N-401: reads a peer's list strictly; any entry with another field, or a bad one, makes the answer malformed", async () => {
    const good = [{ name: "Publisher", kind: "agent", address: "/publisher" },
      { name: "Studio Team", kind: "agent_team", address: "/studio_team", description: "Writes" }, { name: "Blank", kind: "agent", address: "/blank", description: " " }];
    const f = client(async () => answer({ accepted: true, nodeId: PEER.nodeId, agents: good }));
    // A blank description is left out by the one entry builder.
    await expect(f.client.listAvailableAgents(PEER.nodeId)).resolves.toEqual({ accepted: true, agents: [good[0], good[1], { name: "Blank", kind: "agent", address: "/blank" }] });
    const malformed = [
      { agents: [{ ...good[1], members: [{ address: "/studio_team/lead" }] }] },
      { agents: [{ ...good[0], launchConfiguration: { runtimeKind: "codex" } }] },
      { agents: [{ name: "Org", kind: "agent_org", address: "/org" }] },
      { agents: [{ name: "No address", kind: "agent" }] },
      { agents: [{ name: "Relative", kind: "agent", address: "publisher" }] },
      { agents: [{ ...good[0], description: 3 }] },
      { agents: [null] },
      { agents: { publisher: good[0] } },
      {},
    ];
    for (const body of malformed) {
      const m = client(async () => answer({ accepted: true, nodeId: PEER.nodeId, ...body }));
      await expect(m.client.listAvailableAgents(PEER.nodeId), JSON.stringify(body)).resolves.toEqual({ accepted: false, code: "PEER_UNREACHABLE",
        message: 'Node "docker" could not be reached (it answered without its list).' });
    }
  });

  describe("autobyteus-771: launches for a peer and the delegation card", () => {
    const NEED = { address: "/publisher", name: "Publisher", why: "auto_approve_off", detail: "",
      suggestion: { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet", llmConfig: { thinking: "high" }, proposedBy: "model_router", reason: "Free now." } };

    it("sends explicit launches with the start request (layer 1 on the peer)", async () => {
      const f = client(async () => answer({ accepted: true, nodeId: PEER.nodeId, kind: "agent", agentRunId: "publisher_7f3", launches: [] }));
      const launches = { chooser: "the person", whole: { runtime: "codex_app_server", model: "gpt-5.5" }, members: [] };
      await f.client.startDelegatedRun({ ...start, launches } as never);
      expect(JSON.parse(String(f.fetch.mock.calls[0]![1].body)).launches).toEqual(launches);
    });

    it("a refused start carries the agents that need a launch; a malformed list leaves a plain refusal", async () => {
      const refusedWith = (needsLaunch: unknown) => client(async () => answer({ accepted: false, nodeId: PEER.nodeId, code: "AGENT_NEEDS_LAUNCH",
        message: "An agent needs a launch chosen on the delegating node: auto-approve is off here.", target: { kind: "agent", name: "Publisher" }, needsLaunch }));
      await expect(refusedWith([NEED, { ...NEED, address: "/publisher/helper", name: "helper", why: "no_usable_default", suggestion: null }]).client.startDelegatedRun(start))
        .resolves.toMatchObject({ accepted: false, code: "AGENT_NEEDS_LAUNCH", needsLaunch: [NEED, { address: "/publisher/helper", suggestion: null }] });
      for (const bad of [[{ ...NEED, why: "other" }], [{ ...NEED, suggestion: { ...NEED.suggestion, proposedBy: "someone" } }], [{ ...NEED, detail: 3 }], [], "x"]) {
        const refused = await refusedWith(bad).client.startDelegatedRun(start);
        expect(refused, JSON.stringify(bad)).toMatchObject({ accepted: false, code: "AGENT_NEEDS_LAUNCH" });
        expect(refused).not.toHaveProperty("needsLaunch");
      }
    });

    it("asks a peer's available agent runtimes with the runtime; an answer without a report is unreachable", async () => {
      const report = { checkedAt: "2026-12-15T10:00:00.000Z", agentRuntimes: [] };
      const f = client(async () => answer({ accepted: true, nodeId: PEER.nodeId, report }));
      await expect(f.client.availableAgentRuntimes(PEER.nodeId, "codex_app_server")).resolves.toEqual({ accepted: true, report });
      const [url, init] = f.fetch.mock.calls[0]!;
      expect(url).toBe("http://peer:29700/rest/remote/available-agent-runtimes");
      expect(JSON.parse(String(init.body))).toEqual({ fromNodeId: SELF, toNodeId: PEER.nodeId, runtime: "codex_app_server" });
      const bare = client(async () => answer({ accepted: true, nodeId: PEER.nodeId }));
      await expect(bare.client.availableAgentRuntimes(PEER.nodeId)).resolves.toEqual({ accepted: false, code: "PEER_UNREACHABLE",
        message: 'Node "docker" could not be reached (it answered without its runtimes).' });
      expect(JSON.parse(String(bare.fetch.mock.calls[0]![1].body))).toEqual({ fromNodeId: SELF, toNodeId: PEER.nodeId });
    });
  });

  it("refuses an answer from a server that is not the pinned peer (identity mismatch)", async () => {
    const f = client(async () => answer({ accepted: true, nodeId: "srv_someone_else" }));
    await expect(f.client.deliverMessage(message)).resolves.toMatchObject({ accepted: false, code: "PEER_IDENTITY_MISMATCH" });
  });

  it("words a peer's refusal for the agent, naming the peer by this owner's label", async () => {
    const f = client(async () => answer({ accepted: false, nodeId: PEER.nodeId, code: "AGENT_CANNOT_RUN", message: "The model 'x' is not available on codex.",
      target: { kind: "agent", name: "Publisher" } }));
    await expect(f.client.startDelegatedRun(start)).resolves.toEqual({ accepted: false, code: "AGENT_CANNOT_RUN",
      message: `The Agent Publisher on node "docker" cannot run there: The model 'x' is not available on codex.` });
    // autobyteus-261 DEC-407: the target's kind words the text; a malformed target is left out.
    const team = client(async () => answer({ accepted: false, nodeId: PEER.nodeId, code: "AGENT_CANNOT_RUN", message: "the Agent Team changed while it was being started.",
      target: { kind: "agent_team", name: "Studio Team" } }));
    await expect(team.client.startDelegatedRun(start)).resolves.toMatchObject({
      message: `The Agent Team Studio Team on node "docker" cannot run there: the Agent Team changed while it was being started.` });
    const odd = client(async () => answer({ accepted: false, nodeId: PEER.nodeId, code: "AGENT_CANNOT_RUN", message: "x", target: { kind: "agent_org", name: "Org" } }));
    await expect(odd.client.startDelegatedRun(start)).resolves.toMatchObject({ message: `The Agent at that address on node "docker" cannot run there: x` });
  });

  it("maps a transport failure, an HTTP error and a timeout to PEER_UNREACHABLE within the bound (QR-102)", async () => {
    const down = client(async () => { throw new TypeError("fetch failed"); });
    await expect(down.client.startDelegatedRun(start)).resolves.toMatchObject({ accepted: false, code: "PEER_UNREACHABLE", message: expect.stringContaining('Node "docker" could not be reached') });
    const broken = client(async () => answer({}, 500));
    await expect(broken.client.deliverMessage(message)).resolves.toMatchObject({ accepted: false, code: "PEER_UNREACHABLE", message: expect.stringContaining("HTTP 500") });
    const slow = client((_url, init) => new Promise((_resolve, reject) => init.signal!.addEventListener("abort", () => reject(init.signal!.reason))), { timeoutMs: 20 });
    const startedAt = Date.now();
    await expect(slow.client.deliverMessage(message)).resolves.toMatchObject({ accepted: false, code: "PEER_UNREACHABLE",
      message: expect.stringContaining("may have been delivered") });
    expect(Date.now() - startedAt).toBeLessThan(2_000);
  });

  it("sends nothing to a node that is not a peer, and never reaches a private-network peer around the network relay", async () => {
    const onNetwork: PeerNode = { ...PEER, machine: "machine-peer", account: "ryan@example.com" };
    const fetch = vi.fn(async () => answer({ accepted: true, nodeId: PEER.nodeId }));
    const off = { fetch, client: new PeerClient({ peers: { findByName: async () => onNetwork, findByNodeId: async () => onNetwork },
      signer: testSigner(SELF_KEY), connector: testConnector(), ownNodeId: async () => SELF, fetch: fetch as never }) };
    await expect(off.client.deliverMessage(message)).resolves.toMatchObject({ accepted: false, code: "PEER_UNREACHABLE",
      message: expect.stringContaining("private network is not on") });
    const on = client(async () => answer({}));
    await expect(on.client.findPeer("nas")).resolves.toMatchObject({ accepted: false, code: "PEER_NOT_REGISTERED", message: expect.stringContaining('"nas"') });
    await expect(on.client.deliverMessage({ ...message, nodeId: "srv_removed" })).resolves.toMatchObject({ accepted: false, code: "PEER_NOT_REGISTERED" });
    expect(off.fetch).not.toHaveBeenCalled();
    expect(on.fetch).not.toHaveBeenCalled();
    await expect(on.client.findPeer("docker")).resolves.toEqual({ nodeId: PEER.nodeId, name: "docker" });
  });

  it("reads a URL's server identity from its public status route, and refuses what is not an AutoByteus node", async () => {
    const node = client(async () => answer({ nodeId: PEER.nodeId }));
    await expect(node.client.fetchNodeId("http://peer:29700")).resolves.toBe(PEER.nodeId);
    expect(node.fetch.mock.calls[0]![0]).toBe("http://peer:29700/rest/remote-access/status");
    const other = client(async () => answer({ hello: "world" }));
    await expect(other.client.fetchNodeId("http://web")).rejects.toMatchObject({ code: "PEER_NOT_AUTOBYTEUS" });
    const down = client(async () => { throw new TypeError("fetch failed"); });
    await expect(down.client.fetchNodeId("http://down")).rejects.toMatchObject({ code: "PEER_UNREACHABLE" });
  });

  it("one-nodes-tab REQ-707: an identity probe that gets no answer names its cause, never 'fetch failed'", async () => {
    const refused = client(async () => { throw Object.assign(new TypeError("fetch failed"), { cause: Object.assign(new Error("connect ECONNREFUSED"), { code: "ECONNREFUSED" }) }); });
    await expect(refused.client.fetchNodeId("http://localhost:8003")).rejects.toMatchObject({ code: "PEER_UNREACHABLE",
      message: "http://localhost:8003 could not be reached: nothing answers at that address and port.",
      details: { reason: "refused", address: "http://localhost:8003" } });
    const unknownHost = client(async () => { throw Object.assign(new TypeError("fetch failed"), { cause: { code: "ENOTFOUND" } }); });
    await expect(unknownHost.client.fetchNodeId("http://nas.local:29695")).rejects.toMatchObject({ details: { reason: "not_found" } });
    const slow = client((_url, init) => new Promise((_resolve, reject) => init.signal!.addEventListener("abort", () => reject(init.signal!.reason))), { timeoutMs: 20 });
    await expect(slow.client.fetchNodeId("http://blackhole")).rejects.toMatchObject({ details: { reason: "timeout" },
      message: "http://blackhole could not be reached: it did not answer in time." });
    for (const error of [refused, unknownHost, slow]) expect(JSON.stringify(error.fetch.mock.calls.length)).toBe("1");
  });

  it("one-nodes-tab REQ-707: an unreachable peer's refusal carries the reason; the agent's text is unchanged", async () => {
    const refused = client(async () => { throw Object.assign(new TypeError("fetch failed"), { cause: { code: "ECONNREFUSED" } }); });
    await expect(refused.client.checkAvailability(PEER.nodeId)).resolves.toEqual({ accepted: false, code: "PEER_UNREACHABLE", reason: "refused",
      message: 'Node "docker" could not be reached (fetch failed).' });
    const broken = client(async () => answer({}, 500));
    const answered = await broken.client.listAvailableAgents(PEER.nodeId);
    expect(answered).toMatchObject({ accepted: false, code: "PEER_UNREACHABLE" });
    expect("reason" in answered).toBe(false);
  });

  it("calls a server that answered with a page, or with another status, not an AutoByteus node, never unreachable (CR-002)", async () => {
    const page = client(async () => ({ ok: true, status: 200, json: async () => JSON.parse("<!DOCTYPE html><html></html>") }));
    await expect(page.client.fetchNodeId("http://127.0.0.1:3000"))
      .rejects.toMatchObject({ code: "PEER_NOT_AUTOBYTEUS", message: "http://127.0.0.1:3000 is not an AutoByteus node." });
    const missing = client(async () => ({ ok: false, status: 404, json: async () => { throw new Error("no body"); } }));
    await expect(missing.client.fetchNodeId("http://127.0.0.1:8080"))
      .rejects.toMatchObject({ code: "PEER_NOT_AUTOBYTEUS", message: "http://127.0.0.1:8080 is not an AutoByteus node." });
    const slowBody = client(async () => ({ ok: true, status: 200, json: async () => { throw Object.assign(new Error("aborted"), { name: "TimeoutError" }); } }));
    await expect(slowBody.client.fetchNodeId("http://slow")).rejects.toMatchObject({ code: "PEER_UNREACHABLE" });
  });

  it("autobyteus-426 REQ-020: names a host name the node's Host gate refuses; another 403 stays not an AutoByteus node", async () => {
    const hostGate = client(async () => answer({ error: "REMOTE_ACCESS_HOST_REFUSED", code: "REMOTE_ACCESS_HOST_REFUSED",
      message: "Requests addressed to this host name are not accepted by this node." }, 403));
    await expect(hostGate.client.fetchNodeId("http://lvh.me:29695")).rejects.toMatchObject({
      code: "PEER_HOST_REFUSED",
      message: "http://lvh.me:29695 refuses the name lvh.me; add it to AUTOBYTEUS_ALLOWED_HOSTS on that node.",
      details: { address: "http://lvh.me:29695", host: "lvh.me" },
    });
    const otherRefusal = client(async () => answer({ code: "REMOTE_ACCESS_ORIGIN_REFUSED" }, 403));
    await expect(otherRefusal.client.fetchNodeId("http://peer:29700")).rejects.toMatchObject({ code: "PEER_NOT_AUTOBYTEUS" });
    const noBody = client(async () => ({ ok: false, status: 403, json: async () => { throw new Error("no body"); } }));
    await expect(noBody.client.fetchNodeId("http://peer:29700")).rejects.toMatchObject({ code: "PEER_NOT_AUTOBYTEUS" });
  });
});
