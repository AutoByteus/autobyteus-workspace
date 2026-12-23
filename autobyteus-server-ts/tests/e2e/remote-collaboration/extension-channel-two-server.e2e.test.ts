import { createHash, randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  IP, PEER, PRIVATE, extension, nodeBinary, startPrivateTestNetwork, sleep, until,
  type Json, type Node, type PrivateTestNetwork,
} from "../helpers/private-network-test-network.js";
import { thisPlatform } from "../../../src/extensions/domain/extension-description.js";
import { pairNodes } from "../helpers/pair-nodes.js";

/**
 * The extension channel between two real built servers (autobyteus-834 step 3; contract 5, design part 3): a stand-in
 * extension that `provides: "shared-file-system"` (installed through each node's real Extension Manager), whose actions
 * call `ctx.ownNodes` and whose `fromOwnNode` answers. The nodes are paired over the private test network, so every
 * question and stream goes through the network stand-in's relays. The test is each node's "program": it listens on the
 * Unix socket each side's part names, and writes and reads the bytes there. Everything else is the product: the gate,
 * admission, the two routes, the carrier process, TLS with both certificates and the joining of the sockets.
 *
 * The cases run in order on the same two nodes:
 *
 * - EC-01 pairing through the relays; `list`, `ask` both ways, the refusal of an unknown node, the two status fields.
 * - EC-02 a stream through the relay carries 64 MB each way while both nodes' main threads are blocked (QR-003).
 * - EC-03 closing one local socket ends the stream on both nodes.
 * - EC-04 a refusal gives the other part's answer; `end()` ends both sides.
 * - EC-05 the other node's carrier goes silent (SIGSTOP): the stream ends within the liveness limit; then a new one opens.
 * - EC-06 the extension turned off on the other node ends its streams and answers `off`; removed, `notInstalled`.
 * - EC-07 the other node stopped with a stream open: it stops in time, the stream ends and `ask` and `open` answer
 *   `unreachable`.
 * - EC-08 Unpair ends the streams and both answer `notOwnNode`.
 * - EC-09 paired again by plain address (no relay): a stream goes directly, the node stops in time with it open, and
 *   neither node logged a carrier, channel or shutdown failure over all the cases.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build`. macOS or Linux. A packaged desktop app can stand in for the
 * build (N-8; see the harness). Run:
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/remote-collaboration/extension-channel-two-server.e2e.test.ts --no-watch
 */

const ID = "share-standin";

/** The stand-in's server part: its actions call `ctx.ownNodes`; it keeps each stream's `ended` word under the test's tag. */
const SERVER_PART = `const held = new Map();
const track = (tag, connection) => { const entry = { connection, ended: null }; held.set(tag, entry); connection.ended.then((why) => { entry.ended = why; }); };
export default {
  async install() {},
  async start() {},
  async status() { return { ready: true, message: "Sharing.", messageTranslations: { "zh-CN": "共享中。" }, turnOffWarning: { text: "{node} stops sharing." } }; },
  async stop() {},
  actions: {
    async nodes(ctx) { return ctx.ownNodes.list(); },
    async ask(ctx, { json }) { return ctx.ownNodes.ask(json.nodeId, json.input); },
    async open(ctx, { json }) {
      const result = await ctx.ownNodes.open(json.nodeId, json.input, { socketPath: json.socketPath, firstLine: "opener " + json.tag });
      if (!result.ok) return result;
      track(json.tag, result.connection);
      return { ok: true, output: result.output };
    },
    async end(ctx, { json }) { held.get(json.tag).connection.end(); return null; },
    async ended(ctx, { json }) { const entry = held.get(json.tag); return entry ? { why: entry.ended } : null; },
    async busy(ctx, { json }) { const end = Date.now() + json.ms; while (Date.now() < end) {} return true; },
  },
  fromOwnNode: {
    async ask(ctx, from, input) { return { input, from }; },
    async open(ctx, from, input) {
      if (input.refuse) return { refused: { why: "not shared" } };
      return { output: { from: from.nodeId }, to: { socketPath: input.socketPath, firstLine: "accepter " + input.tag }, joined: (connection) => track(input.tag, connection) };
    },
  },
};`;
const STANDIN = {
  description: { id: ID, name: "Share Stand-in", description: "API/E2E stand-in for a shared file system (autobyteus-834).", version: "1.0.0",
    contractVersion: 5, offeredOn: "every-node", platforms: [thisPlatform()], provides: "shared-file-system" },
  serverSource: SERVER_PART,
};

type Peer = { socket: net.Socket; line: string | null; bytes: number; hash: ReturnType<typeof createHash>; closed: boolean };

/** A node's "program": a Unix socket its part names. What the carrier writes first is the part's `firstLine`. */
const program = async (file: string) => {
  const peers: Peer[] = [];
  const server = net.createServer((socket) => {
    const peer: Peer = { socket, line: null, bytes: 0, hash: createHash("sha256"), closed: false };
    let head = Buffer.alloc(0);
    socket.on("data", (chunk: Buffer) => {
      let rest = chunk;
      if (peer.line === null) {
        head = Buffer.concat([head, chunk]);
        const at = head.indexOf("\n");
        if (at < 0) return;
        peer.line = head.subarray(0, at).toString("utf8");
        rest = head.subarray(at + 1);
      }
      peer.bytes += rest.length;
      peer.hash.update(rest);
    });
    socket.on("error", () => undefined);
    socket.on("close", () => { peer.closed = true; });
    peers.push(peer);
  });
  await new Promise<void>((resolve) => server.listen(file, resolve));
  return {
    file,
    peers,
    at: (line: string) => until(`${file}: ${line}`, async () => peers.find((peer) => peer.line === line), 15_000),
    close: () => new Promise<void>((resolve) => { for (const peer of peers) peer.socket.destroy(); server.close(() => resolve()); }),
  };
};
type Program = Awaited<ReturnType<typeof program>>;

const act = async (node: Node, action: string, input: Json = {}): Promise<any> => {
  const response = await fetch(`${node.baseUrl}/rest/extensions/${ID}/actions/${action}`,
    { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input) });
  const body = await response.json() as Json;
  if (response.status !== 200) throw new Error(`${node.name} ${action}: ${response.status} ${JSON.stringify(body)}`);
  return body.output;
};
const endedWord = async (node: Node, tag: string): Promise<string | null> => (await act(node, "ended", { tag }))?.why ?? null;
const ready = (node: Node) => until(`${node.name}: the share stand-in on and ready`, async () => {
  const item = await extension(node, ID);
  return item?.state === "installed" && item.enabled && item.ready && item;
}, 60_000);

/** The carrier is the node's only child process that runs the carrier's file, with the node's own binary. */
const carrierPid = (node: Node): number => {
  const line = execFileSync("ps", ["-A", "-o", "pid=,ppid=,command="], { encoding: "utf8" }).split("\n")
    .find((row) => row.includes("carrier-process.js") && row.includes(nodeBinary) && row.trim().split(/\s+/)[1] === String(node.child!.pid));
  if (!line) throw new Error(`${node.name} has no carrier process`);
  return Number(line.trim().split(/\s+/)[0]);
};

describe.skipIf(process.platform === "win32")("The extension channel between two real servers (stand-in; autobyteus-834)", () => {
  let network!: PrivateTestNetwork;
  let a!: Node, b!: Node;
  let programA!: Program, programB!: Program;

  const open = (tag: string, extra: Json = {}) => act(a, "open",
    { nodeId: b.nodeId, tag, socketPath: programA.file, input: { tag, socketPath: programB.file, ...extra } });
  /** Opens a stream from A to B and gives both programs' ends of it. */
  const stream = async (tag: string): Promise<[Peer, Peer]> => {
    expect(await open(tag)).toEqual({ ok: true, output: { from: a.nodeId } });
    return [await programA.at(`opener ${tag}`), await programB.at(`accepter ${tag}`)];
  };
  const endedOnBoth = async (tag: string, peers: readonly Peer[], ms = 10_000) => {
    await until(`${tag}: both sockets closed`, async () => peers.every((peer) => peer.closed), ms);
    for (const node of [a, b]) await until(`${tag}: ended on ${node.name}`, async () => (await endedWord(node, tag)) !== null, ms);
  };

  beforeAll(async () => {
    network = await startPrivateTestNetwork({ rootPrefix: "ec2s-", extensions: [STANDIN] });
    ({ a, b } = network);
    programA = await program(path.join(network.root, "a.sock"));
    programB = await program(path.join(network.root, "b.sock"));
    for (const node of [a, b]) {
      await node.gql(`mutation{ installExtension(id: "${ID}"){ id } }`);
      await ready(node);
    }
  }, 300_000);

  afterAll(async () => {
    await Promise.all([programA?.close(), programB?.close()]);
    await network?.close();
  }, 120_000);

  it("EC-01 two own nodes paired through the relays: each lists and asks the other; an unknown node is refused; the status fields reach the card", async () => {
    const grant = (await b.gql("mutation($n:String!,$m:String){ createPairingGrant(relation:\"own\", forNodeId:$n, forMachine:$m){ grant } }",
      { n: a.nodeId, m: "machine-a" })).createPairingGrant.grant;
    const paired = (await a.gql(`mutation($address:String!,$grant:String,$nodeId:String,$machine:String){ pairWithNode(address:$address, grant:$grant, nodeId:$nodeId, machine:$machine){ state peer{ ${PEER} } } }`,
      { address: PRIVATE.b, grant, nodeId: b.nodeId, machine: "machine-b" })).pairWithNode;
    expect(paired).toMatchObject({ state: "paired", peer: { relation: "own", paired: true } });

    expect(await act(a, "nodes")).toEqual([expect.objectContaining({ nodeId: b.nodeId, name: expect.any(String) })]);
    expect(await act(a, "ask", { nodeId: b.nodeId, input: { n: 1 } }))
      .toEqual({ ok: true, output: { input: { n: 1 }, from: { nodeId: a.nodeId, name: expect.any(String) } } });
    expect(await act(b, "ask", { nodeId: a.nodeId, input: "back" }))
      .toEqual({ ok: true, output: { input: "back", from: { nodeId: b.nodeId, name: expect.any(String) } } });
    expect(await act(a, "ask", { nodeId: "node-nobody", input: {} })).toEqual({ ok: false, reason: "notOwnNode" });

    const item = (await a.gql("query{ extensions{ extensions{ id messageTranslations turnOffWarning } } }")).extensions.extensions
      .find((entry: Json) => entry.id === ID);
    expect(item).toEqual({ id: ID, messageTranslations: { "zh-CN": "共享中。" }, turnOffWarning: { text: "{node} stops sharing.", translations: null } });
  }, 120_000);

  it("EC-02 a stream through the relay carries 64 MB each way while both nodes' main threads are blocked", async () => {
    network.relayA.closeTunnels();
    const before = network.relayA.asked.length;
    const [atA, atB] = await stream("s1");
    expect(network.relayA.asked.slice(before)).toContain(`${IP.b}:8000`);

    let answered = 0;
    const busy = [a, b].map((node) => act(node, "busy", { ms: 8_000 }).then(() => { answered += 1; }));
    await sleep(500);
    const fromA = randomBytes(64 * 1024 * 1024);
    const fromB = randomBytes(64 * 1024 * 1024);
    const started = Date.now();
    atA.socket.write(fromA);
    atB.socket.write(fromB);
    await until("the bytes arrive", async () => atA.bytes === fromB.length && atB.bytes === fromA.length, 7_000);
    const took = Date.now() - started;
    expect(answered, "both nodes were still busy when the bytes had arrived").toBe(0);
    console.info(`EC-02: 64 MB each way through the relay in ${took} ms while both nodes were busy`);
    expect(atB.hash.digest("hex")).toBe(createHash("sha256").update(fromA).digest("hex"));
    expect(atA.hash.digest("hex")).toBe(createHash("sha256").update(fromB).digest("hex"));
    await Promise.all(busy);
  }, 120_000);

  it("EC-03 closing one local socket ends the stream on both nodes", async () => {
    const atA = await programA.at("opener s1");
    const atB = await programB.at("accepter s1");
    atA.socket.end();
    await endedOnBoth("s1", [atA, atB]);
  }, 60_000);

  it("EC-04 a refusal gives the other part's answer and joins nothing; end() ends both sides", async () => {
    const joined = [programA.peers.length, programB.peers.length];
    expect(await open("no", { refuse: true })).toEqual({ ok: false, reason: "refused", output: { why: "not shared" } });
    await sleep(500);
    expect([programA.peers.length, programB.peers.length]).toEqual(joined);

    const peers = await stream("s2");
    await act(b, "end", { tag: "s2" });
    await endedOnBoth("s2", peers);
  }, 60_000);

  it("EC-05 a silent node: the stream ends within the liveness limit; once it answers again a new one opens", async () => {
    const [atA] = await stream("s3");
    const carrier = carrierPid(b);
    process.kill(carrier, "SIGSTOP");
    let took = 0;
    try {
      const started = Date.now();
      await until("A sees the stream end", async () => atA.closed && (await endedWord(a, "s3")) !== null, 12_000);
      took = Date.now() - started;
    } finally {
      process.kill(carrier, "SIGCONT");
    }
    console.info(`EC-05: the stream to a silent node ended after ${took} ms`);
    expect(took).toBeLessThan(9_000);
    await until("B sees the stream end", async () => (await endedWord(b, "s3")) !== null, 12_000);

    const peers = await stream("s4");
    await act(a, "end", { tag: "s4" });
    await endedOnBoth("s4", peers);
  }, 90_000);

  it("EC-06 Off on the other node ends its streams and answers off; removed there, notInstalled", async () => {
    const peers = await stream("s5");
    await b.gql(`mutation{ setExtensionEnabled(id: "${ID}", enabled: false){ id } }`);
    await until("A sees the stream end", async () => peers[0].closed && (await endedWord(a, "s5")) !== null, 10_000);
    expect(await act(a, "ask", { nodeId: b.nodeId, input: {} })).toEqual({ ok: false, reason: "off" });
    expect(await open("off")).toEqual({ ok: false, reason: "off" });

    await b.gql(`mutation{ removeExtension(id: "${ID}"){ id } }`);
    await until("removed", async () => (await extension(b, ID))?.state === "notInstalled", 30_000);
    expect(await act(a, "ask", { nodeId: b.nodeId, input: {} })).toEqual({ ok: false, reason: "notInstalled" });
    expect(await open("gone")).toEqual({ ok: false, reason: "notInstalled" });

    await b.gql(`mutation{ installExtension(id: "${ID}"){ id } }`);
    await ready(b);
  }, 120_000);

  it("EC-07 the other node stopped with a stream open: it stops in time, the stream ends, and ask and open answer unreachable", async () => {
    const peers = await stream("s6");
    const stopping = Date.now();
    await b.stop();
    expect(Date.now() - stopping, "a handed-over connection does not hold the server's close").toBeLessThan(8_000);
    await until("A sees the stream end", async () => peers[0].closed && (await endedWord(a, "s6")) !== null, 15_000);
    expect(await act(a, "ask", { nodeId: b.nodeId, input: {} })).toEqual({ ok: false, reason: "unreachable" });
    expect(await open("away")).toEqual({ ok: false, reason: "unreachable" });
    await b.start();
    await ready(b);
  }, 180_000);

  it("EC-08 Unpair ends the streams, and both nodes answer notOwnNode", async () => {
    const peers = await stream("s7");
    await a.gql("mutation($n:String!){ unpairPeerNode(nodeId:$n) }", { n: b.nodeId });
    await endedOnBoth("s7", peers);
    expect(await act(a, "nodes")).toEqual([]);
    expect(await act(a, "ask", { nodeId: b.nodeId, input: {} })).toEqual({ ok: false, reason: "notOwnNode" });
    await until("B took the unpairing", async () => ((await act(b, "nodes")) as Json[]).length === 0, 15_000);
    expect(await act(b, "ask", { nodeId: a.nodeId, input: {} })).toEqual({ ok: false, reason: "notOwnNode" });
  }, 90_000);

  it("EC-09 paired by plain address: a stream goes directly, and the node stops in time with it open", async () => {
    await pairNodes({ granter: { gql: (query, variables) => b.gql(query, variables), address: b.baseUrl },
      asker: { gql: (query, variables) => a.gql(query, variables), address: a.baseUrl }, granterName: "Node B", askerName: "Node A" });
    const before = network.relayA.asked.length;
    const [atA, atB] = await stream("s8");
    atA.socket.write("direct");
    await until("the bytes arrive", async () => atB.bytes === 6);
    expect(network.relayA.asked.length, "no tunnel was opened").toBe(before);

    const stopping = Date.now();
    await b.stop();
    expect(Date.now() - stopping).toBeLessThan(8_000);
    await until("A sees the stream end", async () => atA.closed && (await endedWord(a, "s8")) !== null, 15_000);
    for (const node of [a, b]) expect(node.logs.filter((line) => /STREAM_CARRIER|EXTENSION_CHANNEL_FAILED|shutdown exceeded|process-tree sweep/i.test(line))).toEqual([]);
  }, 180_000);
});
