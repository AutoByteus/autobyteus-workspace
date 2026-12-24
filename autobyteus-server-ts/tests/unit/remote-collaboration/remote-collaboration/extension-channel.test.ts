/**
 * autobyteus-834 DS-002: who reaches an extension on another node and how an outcome is named, on both sides of the
 * channel. The bytes, TLS and the carrier process are in `extension-channel-two-server.e2e.test.ts`.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { PEER_SIGNATURE_HEADER } from "../../../../src/node-access/domain/credential-verification.js";
import { PeerExtensionClient, type PeerExtensionClientDependencies } from "../../../../src/remote-collaboration/channel/peer-extension-client.js";
import { streamAcceptedText } from "../../../../src/remote-collaboration/channel/stream-carrier/carrier-messages.js";
import type { AcceptedStream, OpenedStream } from "../../../../src/remote-collaboration/channel/stream-carrier/stream-carrier.js";
import type { PeerNode } from "../../../../src/remote-collaboration/domain/peer-node.js";
import { ExtensionChannelReceiver, type ExtensionsFromOwnNodes } from "../../../../src/remote-collaboration/inbound/extension-channel-receiver.js";

const node = (overrides: Partial<PeerNode> = {}): PeerNode => ({
  nodeId: "node-b", name: "Studio B", address: "http://b.test:8000", machine: null, account: null, provider: null,
  relation: "own", computer: false, addedAt: "2026-12-23T00:00:00.000Z", paired: true, ...overrides,
});
const NOT_OWN_PEERS: ReadonlyArray<readonly [string, Partial<PeerNode>]> = [
  ["a teammate's node", { relation: "teammate" }],
  ["a computer made for agents", { computer: true }],
  ["a pair made before node keys", { paired: false }],
];
const coded = (code: string, message = code): Error => Object.assign(new Error(message), { code });
const CERTIFICATE = "c".repeat(43);

describe("ExtensionChannelReceiver", () => {
  const receiver = (input: { peer?: PeerNode; extensions?: Partial<ExtensionsFromOwnNodes> | "not composed" } = {}) => {
    const peer = input.peer ?? node();
    const extensions = {
      usable: vi.fn(async () => undefined),
      askFromOwnNode: vi.fn(async (_id: string, from: unknown, asked: unknown) => ({ from, asked })),
      openFromOwnNode: vi.fn(async () => ({ refused: "no" })),
      ...(input.extensions === "not composed" ? {} : input.extensions),
    };
    const carrier = { certificate: vi.fn(async () => CERTIFICATE), accept: vi.fn(async (_owner: unknown, _stream: AcceptedStream) => ({} as never)) };
    const gateway = {
      admit: vi.fn(async (body: unknown, _caller: unknown, parse: (value: unknown) => any, handle: (request: any, peer: PeerNode) => Promise<any>) =>
        ({ status: 200, answer: { nodeId: "node-a", ...await handle(parse(body), peer) } })),
    };
    return {
      carrier, extensions,
      subject: new ExtensionChannelReceiver({ gateway: gateway as never, carrier, nodeKey: { sign: vi.fn(async (data: string) => `signed:${data}`) },
        extensions: () => {
          if (input.extensions === "not composed") throw new Error("not composed");
          return extensions as ExtensionsFromOwnNodes;
        } }),
    };
  };
  const question = { fromNodeId: "node-b", toNodeId: "node-a", extensionId: "share", input: { n: 1 } };
  const opening = { fromNodeId: "node-b", toNodeId: "node-a", extensionId: "share", certificate: "o".repeat(43) };
  const upgrade = (handOver: (() => never) | (() => object) | null) => ({
    method: "GET", url: "/rest/remote/extension-streams", headers: { [PEER_SIGNATURE_HEADER]: "request-signature" }, handOver: handOver as never,
  });

  it("NAS-99 answers an own node's question with the extension's output, naming the asking node", async () => {
    const { subject } = receiver();
    await expect(subject.message(question, null)).resolves.toEqual({
      status: 200, answer: { nodeId: "node-a", accepted: true, output: { from: { nodeId: "node-b", name: "Studio B" }, asked: { n: 1 } } },
    });
  });

  it.each(NOT_OWN_PEERS)("NAS-100 refuses %s without calling the extension: a question and a stream", async (_what, overrides) => {
    const { subject, extensions, carrier } = receiver({ peer: node(overrides) });
    const handOver = vi.fn(() => ({}));
    expect((await subject.message(question, null)).answer).toMatchObject({ accepted: false, code: "NOT_AN_OWN_NODE" });
    expect(await subject.acceptStream(opening, null, upgrade(handOver))).toMatchObject({ status: 403, answer: { code: "NOT_AN_OWN_NODE" } });
    expect(extensions.askFromOwnNode).not.toHaveBeenCalled();
    expect(extensions.usable).not.toHaveBeenCalled();
    expect(handOver).not.toHaveBeenCalled();
    expect(carrier.accept).not.toHaveBeenCalled();
  });

  it("gives the extension's own refusal codes, and EXTENSION_FAILED for anything else and for an answer over 64 KB", async () => {
    for (const code of ["EXTENSION_NOT_INSTALLED", "EXTENSION_OFF", "EXTENSION_BUSY"]) {
      const { subject } = receiver({ extensions: { askFromOwnNode: async () => { throw coded(code); }, usable: async () => { throw coded(code); } } });
      expect((await subject.message(question, null)).answer).toMatchObject({ accepted: false, code });
      expect(await subject.acceptStream(opening, null, upgrade(() => ({})))).toMatchObject({ status: 403, answer: { code } });
    }
    const failing = receiver({ extensions: { askFromOwnNode: async () => { throw coded("ACTION_FAILED", "a secret of the part"); } } });
    expect((await failing.subject.message(question, null)).answer).toEqual({
      nodeId: "node-a", accepted: false, code: "EXTENSION_FAILED", message: "The extension could not answer.",
    });
    const large = receiver({ extensions: { askFromOwnNode: async () => "x".repeat(64 * 1024) } });
    expect((await large.subject.message(question, null)).answer).toMatchObject({ accepted: false, code: "EXTENSION_FAILED" });
    // A node that has not composed its extensions yet: a failed call, never "not installed", which would end a connection.
    const early = receiver({ extensions: "not composed" });
    expect((await early.subject.message(question, null)).answer).toMatchObject({ accepted: false, code: "EXTENSION_FAILED" });
    expect(await early.subject.acceptStream(opening, null, upgrade(() => ({})))).toMatchObject({ status: 403, answer: { code: "EXTENSION_FAILED" } });
  });

  it("NAS-99 hands a stream to the carrier with the answer signed for the carrier's certificate, and the part decides inside", async () => {
    const joined = vi.fn();
    const { subject, carrier, extensions } = receiver({ extensions: {
      openFromOwnNode: vi.fn(async (_id: string, _from: unknown, input: unknown) =>
        input === "no" ? { refused: "not shared" } : { output: "yes", to: { socketPath: "/tmp/p.sock" }, joined }),
    } });
    const socket = {};
    await expect(subject.acceptStream(opening, null, upgrade(() => socket))).resolves.toBeNull();

    const [owner, accepted] = carrier.accept.mock.calls[0]!;
    expect(owner).toEqual({ peerNodeId: "node-b", extensionId: "share" });
    expect(accepted).toMatchObject({ socket, pinned: opening.certificate, frame: {
      accepted: true, nodeId: "node-a", certificate: CERTIFICATE, signature: `signed:${streamAcceptedText("request-signature", CERTIFICATE)}`,
    } });
    await expect(accepted.decide("no")).resolves.toEqual({ accepted: false, output: "not shared" });
    await expect(accepted.decide("yes")).resolves.toEqual({ accepted: true, output: "yes", to: { socketPath: "/tmp/p.sock" } });
    const connection = { ended: new Promise<string>(() => undefined), end: () => undefined };
    accepted.joined(connection);
    expect(joined).toHaveBeenCalledWith(connection);
    expect(extensions.openFromOwnNode).toHaveBeenCalledWith("share", { nodeId: "node-b", name: "Studio B" }, "yes");
  });

  it("refuses a stream whose connection cannot be handed over (this node's own TLS port)", async () => {
    const { subject, carrier } = receiver();
    expect(await subject.acceptStream(opening, null, upgrade(null))).toMatchObject({ status: 403, answer: { accepted: false, code: "EXTENSION_FAILED" } });
    expect(carrier.accept).not.toHaveBeenCalled();
  });
});

describe("PeerExtensionClient", () => {
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

  const client = (input: {
    peers?: PeerNode[]; answer?: () => Promise<Response>; opened?: OpenedStream | Promise<OpenedStream>; unavailable?: boolean;
  } = {}) => {
    const peers = input.peers ?? [node()];
    const fetched = vi.fn(async (_url: string, _init?: RequestInit) => (input.answer ?? (async () => reply(200, { accepted: true, nodeId: "node-b", output: "hi" })))());
    const carrier = { certificate: vi.fn(async () => CERTIFICATE), open: vi.fn(async () => input.opened ?? { ok: false as const, kind: "unreachable" as const, detail: "down" }) };
    const dependencies: PeerExtensionClientDependencies = {
      peers: {
        list: async () => peers,
        findByNodeId: async (nodeId) => peers.find((peer) => peer.nodeId === nodeId) ?? null,
        peerKey: async () => ({ publicKey: "key-of-b" }),
      },
      signer: { headers: async () => ({ [PEER_SIGNATURE_HEADER]: "request-signature" }) },
      connector: { target: async (route, routePath) => input.unavailable ? { kind: "unavailable", detail: "off" }
        : { kind: "direct", url: new URL(`${route.address}${routePath}`), pathWithQuery: routePath, dispatcher: null as never } },
      carrier,
      ownNodeId: async () => "node-a",
      fetch: fetched as never,
    };
    return { fetched, carrier, nodes: new PeerExtensionClient(dependencies).forExtension("share") };
  };
  const reply = (status: number, body: unknown): Response => new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
  const to = { socketPath: "/tmp/p.sock" };

  it("lists and reaches only the owner's own computers", async () => {
    const others = NOT_OWN_PEERS.map(([_what, overrides], index) => node({ ...overrides, nodeId: `other-${index}` }));
    const { nodes, fetched, carrier } = client({ peers: [node(), ...others] });
    expect(await nodes.list()).toEqual([{ nodeId: "node-b", name: "Studio B" }]);
    for (const other of [...others.map((peer) => peer.nodeId), "node-nobody"]) {
      expect(await nodes.ask(other, {})).toEqual({ ok: false, reason: "notOwnNode" });
      expect(await nodes.open(other, {}, to)).toEqual({ ok: false, reason: "notOwnNode" });
    }
    expect(fetched).not.toHaveBeenCalled();
    expect(carrier.open).not.toHaveBeenCalled();
  });

  it("asks over the peer's route, signed, and gives the output", async () => {
    const { nodes, fetched } = client();
    expect(await nodes.ask("node-b", { n: 1 })).toEqual({ ok: true, output: "hi" });
    const [url, init] = fetched.mock.calls[0]!;
    expect(url).toBe("http://b.test:8000/rest/remote/extension-messages");
    expect(JSON.parse(init!.body as string)).toEqual({ fromNodeId: "node-a", toNodeId: "node-b", extensionId: "share", input: { n: 1 } });
    expect(init!.headers).toMatchObject({ [PEER_SIGNATURE_HEADER]: "request-signature" });
  });

  it.each([
    [401, { code: "NODE_CREDENTIAL_INVALID" }, "unreachable"],
    [200, { accepted: false, code: "NOT_AN_OWN_NODE" }, "notOwnNode"],
    [200, { accepted: false, code: "PEER_NOT_REGISTERED" }, "notOwnNode"],
    [404, "Route not found", "notInstalled"],
    [200, { accepted: false, code: "EXTENSION_NOT_INSTALLED" }, "notInstalled"],
    [200, { accepted: false, code: "EXTENSION_OFF" }, "off"],
    [200, { accepted: false, code: "EXTENSION_BUSY" }, "unreachable"],
    [502, "Bad gateway", "unreachable"],
    [504, "", "unreachable"],
    [200, { accepted: false, code: "EXTENSION_FAILED" }, "failed"],
    [500, "boom", "failed"],
  ] as const)("names an answer %i %j `%s`, for a question and for a stream", async (status, body, reason) => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const text = typeof body === "string" ? body : JSON.stringify(body);
    const { nodes } = client({ answer: async () => reply(status, body), opened: { ok: false, kind: "answered", status, body: text } });
    expect(await nodes.ask("node-b", {})).toEqual({ ok: false, reason });
    expect(await nodes.open("node-b", {}, to)).toEqual({ ok: false, reason });
  });

  it("tries again after a 401: the same call answers once that node takes the signature", async () => {
    let takes = false;
    const { nodes } = client({ answer: async () => (takes ? reply(200, { accepted: true, nodeId: "node-b", output: "back" })
      : reply(401, { code: "NODE_CREDENTIAL_INVALID" })) });
    expect(await nodes.ask("node-b", {})).toEqual({ ok: false, reason: "unreachable" });
    takes = true;
    expect(await nodes.ask("node-b", {})).toEqual({ ok: true, output: "back" });
  });

  it("names a node it cannot reach `unreachable`, and another node's answer `failed`", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect(await client({ unavailable: true }).nodes.ask("node-b", {})).toEqual({ ok: false, reason: "unreachable" });
    expect(await client({ unavailable: true }).nodes.open("node-b", {}, to)).toEqual({ ok: false, reason: "unreachable" });
    expect(await client({ answer: async () => { throw new Error("ECONNREFUSED"); } }).nodes.ask("node-b", {})).toEqual({ ok: false, reason: "unreachable" });
    expect(await client().nodes.open("node-b", {}, to)).toEqual({ ok: false, reason: "unreachable" });
    expect(await client({ answer: async () => reply(200, { accepted: true, nodeId: "node-x", output: 1 }) }).nodes.ask("node-b", {}))
      .toEqual({ ok: false, reason: "failed" });
    expect(warn).toHaveBeenCalledWith("EXTENSION_CHANNEL_FAILED: share: another node answered at the peer's address");
  });

  it("opens a stream with the carrier's fingerprint in the signed path; gives the other part's refusal", async () => {
    const connection = { ended: new Promise<string>(() => undefined), end: () => undefined };
    const { nodes, carrier } = client({ opened: { ok: true, output: "go", connection } });
    expect(await nodes.open("node-b", { n: 1 }, { socketPath: "/tmp/p.sock", firstLine: "hello" })).toEqual({ ok: true, output: "go", connection });
    expect(carrier.open).toHaveBeenCalledWith({ peerNodeId: "node-b", extensionId: "share" }, expect.objectContaining({
      url: expect.stringContaining(`certificate=${CERTIFICATE}`), signature: "request-signature", peerKey: "key-of-b",
      input: { n: 1 }, to: { socketPath: "/tmp/p.sock", firstLine: "hello" },
    }));
    expect(await client({ opened: { ok: false, kind: "refused", output: "why" } }).nodes.open("node-b", {}, to))
      .toEqual({ ok: false, reason: "refused", output: "why" });
  });

  it("refuses a `to` without a socket or with a line break in its first line, without opening", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { nodes, carrier } = client();
    expect(await nodes.open("node-b", {}, { socketPath: "" })).toEqual({ ok: false, reason: "failed" });
    expect(await nodes.open("node-b", {}, { socketPath: "/tmp/p.sock", firstLine: "a\nb" })).toEqual({ ok: false, reason: "failed" });
    expect(carrier.open).not.toHaveBeenCalled();
  });

  it("answers within its limits and ends a stream that opens after that", async () => {
    vi.useFakeTimers();
    const end = vi.fn();
    let open!: (result: OpenedStream) => void;
    const { nodes } = client({ answer: () => new Promise<Response>(() => undefined), opened: new Promise<OpenedStream>((resolve) => { open = resolve; }) });
    const asked = nodes.ask("node-b", {});
    const opened = nodes.open("node-b", {}, to);
    await vi.advanceTimersByTimeAsync(5_000);
    await expect(asked).resolves.toEqual({ ok: false, reason: "unreachable" });
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(opened).resolves.toEqual({ ok: false, reason: "unreachable" });
    expect(end).not.toHaveBeenCalled();
    open({ ok: true, output: null, connection: { ended: new Promise<string>(() => undefined), end } });
    await vi.advanceTimersByTimeAsync(0);
    expect(end).toHaveBeenCalledTimes(1);
  });
});
