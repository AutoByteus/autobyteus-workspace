/**
 * Computers With AutoByteus in the real Computer Engine, with no provider key (autobyteus-27 API-13; DEC-010, DEC-017):
 * a test-owned BUILT host node (this worktree's `dist/app.js`, its own data root and HOME) installs the Computer Engine,
 * loads a node image into its virtual machine and creates computers With AutoByteus. Everything between the host and the
 * computer's node is the product's: the container, the engine's network, pairing, package import, the peer channel, the
 * relay node's handler and forwarder. Only the relay node's provider boundary is scripted, on the host alone
 * (`helpers/keyless-relay-seam.mjs`): every relay's origin is this test's loopback Messages endpoint
 * (`helpers/scripted-anthropic-provider.ts`), and the vault is one synthetic non-secret held in memory. No key, vault or
 * provider is used, and nothing here shows provider inference.
 *
 * Cases (in order, on one machine):
 * - RLY-01: Install; an agent's plain computer (the machine runs); the node images loaded into the machine.
 * - RLY-02 (AC-002): an agent's computer With AutoByteus with an agent package and a shared folder is ready; host and
 *   computer are paired; the computer is offered the one relay; the package's agent is listed.
 * - RLY-03 (AC-002): a native turn on the computer's node is answered through the host's relay: the provider sees the
 *   request with the host's (synthetic) key, the relay node logs the computer's peer, both counts agree.
 * - RLY-04 (AC-002, AC-003): the host's agent delegates to the imported agent; it writes a file and replies with it; the
 *   reply and the file reach the host, and the file is in the computer's workspace folder owned by the node's user.
 * - RLY-05 (AC-003): neither the synthetic key nor the host's owner credential is in the computer or its folders, and the
 *   key is not in the host's data (relay log included) or output; destroying the computer removes its container, peer
 *   and record.
 * - RLY-06 (AC-011): a kept computer With AutoByteus answers a relayed turn before and after its stop and start and the
 *   host node's restart; it stays paired, with the same node ID and address.
 * - RLY-07: Remove deletes the machine and forgets the kept computer; the host's Docker was never called.
 *
 * Gate: RUN_COMPUTER_ENGINE_RELAY_LIVE_E2E=1 on an Apple silicon Mac or Linux x86_64 with a built server,
 * COMPUTER_ENGINE_LIVE_E2E_PACKAGE (the extensions repository's `computer-engine` folder),
 * COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS (the pinned engine files), COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGES (a `docker save`
 * archive for the machine's architecture) and COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGE_1 (its tag: this worktree's server
 * package over a release image, TESTING.md Computers). The plain computer image (1.1 GB) is pulled in the machine; the
 * computer's node may use the internet, the relay's upstream is loopback only. Command (repository root; about 20
 * minutes):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" \
 *     RUN_COMPUTER_ENGINE_RELAY_LIVE_E2E=1 COMPUTER_ENGINE_LIVE_E2E_PACKAGE=<extensions>/computer-engine \
 *     COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS=<folder> COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGES=<archive> \
 *     COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGE_1=<tag> \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-engine-relay-keyless-live.e2e.test.ts --no-watch
 * COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR (optional) keeps one value-free JSON summary per case. Afterwards nothing of the
 * test is left: Remove deletes the machine, and the failsafe deletes it by its exact folder.
 */
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { disposeHarness } from "../applications/helpers/listing-harness.js";
import { removeOwnedTestRuntime } from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { COMPUTER_ENGINE_ID, TestExtensionCatalog, engineSpawn, extensionItem, extensionList, extensionMutation, settledExtension } from "./helpers/test-engine.js";
import { EngineTestNode, engineOf, enginePackage, evidenceWriter, until, type Json } from "./helpers/engine-test-node.js";
import { ENGINE_TEST_PLATFORM } from "./helpers/engine-test-platform.js";
import { ScriptedAnthropicProvider, type ScriptedRequest } from "./helpers/scripted-anthropic-provider.js";
import { RELAY_MODEL, nodeClient, relayWindow, replyWithFile, writeAgentPackage, writeTask } from "./helpers/relayed-node-client.js";

const GATE = process.env.RUN_COMPUTER_ENGINE_RELAY_LIVE_E2E === "1";
const PACKAGE = process.env.COMPUTER_ENGINE_LIVE_E2E_PACKAGE?.trim() ?? "";
const DOWNLOADS = process.env.COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS?.trim() ?? "";
const NODE_IMAGES = process.env.COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGES?.trim() ?? "";
const NODE_IMAGE = process.env.COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGE_1?.trim() ?? "";
const EVIDENCE_DIR = process.env.COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR?.trim() || "";
const READY = GATE && ENGINE_TEST_PLATFORM !== null && path.isAbsolute(PACKAGE)
  && fs.existsSync(path.join(PACKAGE, "extension.json")) && path.isAbsolute(DOWNLOADS)
  && path.isAbsolute(NODE_IMAGES) && fs.existsSync(NODE_IMAGES) && Boolean(NODE_IMAGE);
const VM_CASE = 1_800_000;
const SEAM = pathToFileURL(path.join(import.meta.dirname, "helpers/keyless-relay-seam.mjs")).href;
const PACKAGES_WORKSPACE = "/home/autobyteus/workspace";
/** A computer node's setup code over its local control socket (memory only), as `computer-live.e2e.test.ts`. */
const SETUP = 'const s=require("net").createConnection(process.argv[1],()=>s.write("access-code\\n"));s.setTimeout(5000,()=>process.exit(1));let d="";s.setEncoding("utf8");s.on("data",(c)=>{d+=c});s.on("end",()=>{let r={};try{r=JSON.parse(d)}catch{}if(!r.setupCode)process.exit(1);process.stdout.write(r.setupCode)});s.on("error",()=>process.exit(1))';
const evidence = evidenceWriter(EVIDENCE_DIR);
const tag = () => randomUUID().replaceAll("-", "").slice(0, 10);
const counted = (values: string[]) => values.reduce<Record<string, number>>((all, value) => ({ ...all, [value]: (all[value] ?? 0) + 1 }), {});

describe.skipIf(!READY)("computers With AutoByteus in the real Computer Engine, relayed to a scripted provider (autobyteus-27 API-13)", () => {
  const catalog = new TestExtensionCatalog();
  const provider = new ScriptedAnthropicProvider();
  let node: EngineTestNode;
  const engine = () => engineOf(node, EVIDENCE_DIR);
  const docker = (...args: string[]) => engine().docker(...args);
  const machineProcesses = () => engine().machineProcesses();
  /** Every computer this test created (the failsafe removes exactly these, and their kept volumes, while the machine runs). */
  const createdIds = new Set<string>();
  let plain = "";
  let computer: Json = {};
  let record: Json = {};
  let lab = "";

  const seamLines = () => node.outputMatching(/RELAY_SEAM_APPLIED/);
  const hostPeers = async (): Promise<Json[]> => (await node.gql("{ peerNodes { nodeId name paired relation computer } }")).peerNodes;
  const nodeCredential = async (computerId: string, port: number): Promise<string> => {
    const code = (await docker("exec", `autobyteus-${computerId}`, "node", "-e", SETUP, "/home/autobyteus/data/node-access/local-control.sock")).stdout.trim();
    const issued = await (await fetch(`http://127.0.0.1:${port}/rest/node-access/setup-exchanges`, { method: "POST",
      headers: { "content-type": "application/json" }, body: JSON.stringify({ setupCode: code, desktopName: "keyless relay live e2e" }) })).json() as Json;
    if (typeof issued.credential !== "string") throw new Error("no computer credential");
    return issued.credential;
  };
  /** One new run on the computer's node, one turn, and what the provider and the relay node saw of it. */
  const relayedTurn = async (port: number, credential: string, computerNodeId: string, label: string) => {
    const client = nodeClient(`http://127.0.0.1:${port}`, credential);
    const request = tag();
    const window = relayWindow(provider, node.dataRoot);
    const runId = await client.nativeRun(label, PACKAGES_WORKSPACE);
    const answer = await client.turn(runId, `Answer with the reply for RLY-REQUEST-${request} and nothing else.`);
    const seen = await window();
    const summary = { completed: answer.completed, errors: answer.errors, replied: answer.frames.includes(`RLY-REPLY-${request}`),
      upstream: seen.upstream.map((r: ScriptedRequest) => ({ path: `${r.method} ${r.path}`, credential: r.credential, model: r.model, stream: r.stream,
        script: r.script, matchesRequest: r.tag === request, autobyteusHeaders: r.autobyteusHeaders })),
      relay: seen.relay.map((l: Json) => `${l.relayId}/${l.relayCredentialKind} ${l.method} ${l.path} -> ${l.status ?? l.error} from ${l.peerNodeId === computerNodeId ? "the computer" : "another peer"}`) };
    return summary;
  };
  const expectRelayed = (turn: Awaited<ReturnType<typeof relayedTurn>>, label: string) => {
    expect(turn.completed, `${label}: ${turn.errors.join(" | ")}`).toBe(true);
    expect(turn.replied, label).toBe(true);
    expect(turn.upstream.filter((r) => r.script === "turn" && r.matchesRequest), label).toHaveLength(1);
    expect(turn.upstream.every((r) => r.path === "POST /v1/messages" && r.credential === "synthetic" && r.autobyteusHeaders.length === 0), label).toBe(true);
    expect(turn.relay, label).toEqual(turn.upstream.map(() => "anthropic/apiKey POST /v1/messages -> 200 from the computer"));
  };
  const relayVariables = async (computerId: string): Promise<string[]> => (JSON.parse((await docker("inspect", `autobyteus-${computerId}`,
    "--format", "{{json .Config.Env}}")).stdout) as string[]).filter((entry) => entry.startsWith("AUTOBYTEUS_PROVIDER_RELAY")).sort();
  const keptReady = async (computerId: string, label: string) => {
    let entry: Json | null = null;
    await until(async () => {
      entry = ((await node.rest("GET", "/computers")).body.computers as Json[]).find((e) => e.computerId === computerId) ?? null;
      if (entry?.note?.code === "startFailed") throw new Error(String(entry.note.message));
      return entry?.state === "ready";
    }, label, 900_000, 500);
    return entry! as Json;
  };
  const nodeAnswers = (port: number, credential: string) => until(async () => {
    try { await nodeClient(`http://127.0.0.1:${port}`, credential).gql("{ __typename }"); return true; } catch { return false; }
  }, "the computer's node answers", 300_000, 500);

  beforeAll(async () => {
    await catalog.start();
    await provider.start();
    node = new EngineTestNode("rly", catalog, { AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS: DOWNLOADS, AUTOBYTEUS_COMPUTER_NODE_IMAGE: NODE_IMAGE,
      NODE_OPTIONS: `--import=${SEAM}`, KEYLESS_RELAY_UPSTREAM: provider.origin }, { evidenceDir: EVIDENCE_DIR });
    await node.start();
    expect((await extensionList(node.url)).platform).toBe(ENGINE_TEST_PLATFORM!.id);
  }, 300_000);

  afterAll(async () => {
    // Failsafe, by exact names: this test's computers and their kept volumes, then its machine and both of its folders.
    if (node?.node && machineProcesses().length > 0) {
      for (const id of createdIds) {
        await docker("rm", "-f", "-v", `autobyteus-${id}`);
        for (const part of ["home", "data", "root", "server-packages"]) await docker("volume", "rm", `autobyteus-${id}-${part}`);
      }
    }
    if (node?.node) await node.halt().catch(() => undefined);
    if (node && fs.existsSync(path.join(node.extensionFolder, "data", "lima", "bin", "limactl")) && fs.existsSync(node.shortDir)) {
      await engine().limactl("stop", "--force", "c");
      await engine().limactl("delete", "--force", "c");
    }
    if (node) evidence("RLY-cleanup", { machineProcesses: machineProcesses() });
    await removeOwnedTestRuntime(node?.runtimeRoot).catch(() => undefined);
    node?.dispose();
    await provider.stop().catch(() => undefined);
    await catalog.stop().catch(() => undefined);
    await disposeHarness().catch(() => undefined);
  }, 300_000);

  it("RLY-01: Install, an agent's plain computer, and the node images in the machine", async () => {
    const { description, built } = await enginePackage(PACKAGE, "1.0.0");
    catalog.publish([catalog.entry(description, built.bytes)]);
    expect((await extensionList(node.url, true)).catalog).toBe("verified");
    await extensionMutation(node.url, "installExtension", COMPUTER_ENGINE_ID);
    const installed = await settledExtension(node.url, COMPUTER_ENGINE_ID, 900_000);
    expect(installed).toMatchObject({ state: "installed", ready: true });
    const created = await node.callTool("create_computer", {});
    expect(created.ok, `${created.code}: ${created.message ?? created.text}`).toBe(true);
    plain = created.result!.computerId;
    createdIds.add(plain);
    const load = await new Promise<{ code: number | null; out: string }>((resolve) => {
      const { command, env } = engineSpawn(engine().endpoint());
      const child = spawn(command, ["load", "-q", "-i", NODE_IMAGES], { env });
      let out = "";
      child.stdout.on("data", (c) => { out += c; });
      child.stderr.on("data", (c) => { out += c; });
      child.on("close", (code) => resolve({ code, out }));
    });
    const image = await docker("image", "inspect", NODE_IMAGE, "--format", "{{.Id}} {{.Architecture}}");
    evidence("RLY-01", { installed: { state: installed.state, installedVersion: installed.installedVersion }, seam: seamLines().length,
      loaded: load.out.trim().split("\n"), image: { tag: NODE_IMAGE, inspected: image.stdout.trim() } });
    expect(load.code, load.out).toBe(0);
    expect(image.code).toBe(0);
    expect(seamLines(), "the seam points the relays at this test's endpoint").toEqual([expect.stringContaining(`upstream=${provider.origin}`)]);
  }, VM_CASE);

  it("RLY-02 (AC-002): a computer With AutoByteus is ready, paired, offered the relay, with its package and folder", async () => {
    // SR-036/037 real proof ("Real proof after review and implementation", design-spec.md § SR-036): create a
    // computer With AutoByteus at least five times in this one run, recording every attempt and every logged
    // "pairing attempt" reason. The first four are throwaway (created, confirmed paired, then destroyed); the
    // fifth is this case's own kept computer, used below and by RLY-03..07.
    let seenPairingLines = 0;
    const newPairingLines = () => {
      const lines = node.outputMatching(/pairing attempt/);
      const fresh = lines.slice(seenPairingLines);
      seenPairingLines = lines.length;
      return fresh;
    };
    const packageDir = writeAgentPackage(path.join(node.fixtures, "relay-package"), "Relay Worker");
    const repeats: Json[] = [];
    for (let n = 1; n <= 4; n += 1) {
      const start = Date.now();
      const extra = await node.callTool("create_computer", { autobyteus: { agentPackages: [packageDir] } });
      const readyMsN = Date.now() - start;
      if (!extra.ok) node.keepOutput();
      expect(extra.ok, `repeat ${n}/5: ${extra.code}: ${extra.message ?? extra.text}`).toBe(true);
      const extraId = extra.result!.computerId as string;
      createdIds.add(extraId);
      const pairingAttemptLines = newPairingLines();
      const destroyedExtra = await node.callTool("destroy_computer", { computerId: extraId });
      createdIds.delete(extraId);
      expect(destroyedExtra.ok, `repeat ${n}/5 destroy`).toBe(true);
      repeats.push({ n, ok: extra.ok, readyMs: readyMsN, pairingAttemptLines, destroyed: destroyedExtra.ok });
    }

    const shared = path.join(node.home, "AutoByteus-Shared", "inputs");
    fs.mkdirSync(shared, { recursive: true });
    fs.writeFileSync(path.join(shared, "input.txt"), "shared input\n");
    const started = Date.now();
    const created = await node.callTool("create_computer", { autobyteus: { agentPackages: [packageDir] }, sharedFolders: [{ name: "inputs" }] });
    const readyMs = Date.now() - started;
    if (!created.ok) node.keepOutput();
    expect(created.ok, `repeat 5/5: ${created.code}: ${created.message ?? created.text}`).toBe(true);
    const pairingAttemptLines5 = newPairingLines();
    computer = created.result!;
    createdIds.add(computer.computerId);
    record = node.records().find((r) => r.computerId === computer.computerId)!;
    const destroyed = await node.callTool("destroy_computer", { computerId: plain });
    createdIds.delete(plain);
    const hostNodeId = ((await (await fetch(`${node.url}/rest/remote-access/status`)).json()) as Json).nodeId;
    const peers = (await hostPeers()).filter((p) => p.computer === true);
    const port = record.node.port;
    const credential = await nodeCredential(computer.computerId, port);
    const client = nodeClient(`http://127.0.0.1:${port}`, credential);
    const computerPeers = (await client.gql("{ peerNodes { nodeId name paired relation computer } }")).peerNodes as Json[];
    const availability = (await client.gql("query($n: String!) { peerNodeAvailability(nodeId: $n) { available refusalCode } }",
      { n: computerPeers[0]?.nodeId })).peerNodeAvailability;
    const relays = await relayVariables(computer.computerId);
    const folder = await node.callTool("run_in_computer", { computerId: computer.computerId,
      argv: ["sh", "-c", "cat /home/autobyteus/shared/inputs/input.txt; touch /home/autobyteus/shared/inputs/x; echo touch=$?"] });
    const release = (await docker("exec", `autobyteus-${computer.computerId}`, "cat", "/opt/autobyteus/server-package/dist/release-identity.json")).stdout.trim();
    const models = await client.nativeModels();
    evidence("RLY-02", { repeats, attempt5: { readyMs, pairingAttemptLines: pairingAttemptLines5 }, plainDestroyed: destroyed.ok, state: record.state, image: record.image, release,
      agents: computer.node?.agents, sharedFolders: computer.sharedFolders, hostPeers: peers, computerPeers, availability,
      relayVariables: relays.map((entry) => entry.replace(hostNodeId, "<host node>")), shared: folder.result?.stdout, hasRelayModel: models.includes(RELAY_MODEL) });
    expect(repeats.every((entry) => entry.ok && entry.destroyed), JSON.stringify(repeats)).toBe(true);
    expect(record).toMatchObject({ state: "ready", image: NODE_IMAGE });
    expect(peers).toEqual([expect.objectContaining({ name: computer.computerId, paired: true, nodeId: record.node.nodeId })]);
    expect(computerPeers).toEqual([expect.objectContaining({ name: "host", paired: true, relation: "own", nodeId: hostNodeId })]);
    expect(availability).toEqual({ available: true, refusalCode: null });
    expect(relays).toEqual(["AUTOBYTEUS_PROVIDER_RELAYS=anthropic", "AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES=",
      `AUTOBYTEUS_PROVIDER_RELAY_PEER=${hostNodeId}`]);
    expect(computer.node.agents.map((a: Json) => a.name)).toEqual(["Relay Worker"]);
    expect(folder.result?.stdout).toBe("shared input\ntouch=1\n");
    expect(models).toContain(RELAY_MODEL);
  }, VM_CASE);

  it("RLY-03 (AC-002): a native turn on the computer's node is answered through the host's relay", async () => {
    const credential = await nodeCredential(record.computerId, record.node.port);
    const turn = await relayedTurn(record.node.port, credential, record.node.nodeId, "relay-turn");
    evidence("RLY-03", turn);
    expectRelayed(turn, "the computer's turn");
  }, VM_CASE);

  it("RLY-04 (AC-002, AC-003): the host's agent delegates to the imported agent and gets its file back", async () => {
    const token = `report-${tag()}`;
    const file = `${PACKAGES_WORKSPACE}/${token}.md`;
    const window = relayWindow(provider, node.dataRoot);
    const delegated = await node.callTool("delegate_task", { recipient_address: computer.node.agents[0].address, node: computer.computerId,
      description: writeTask(file, token) });
    expect(delegated.ok, delegated.text).toBe(true);
    const reply = await replyWithFile({ url: node.url, gql: (query, variables) => node.gql(query, variables) }, node.evaluator, token);
    await until(() => provider.requests.some((r) => r.script === "task-done" && r.tag === token), "the delegated agent ends its turn", 120_000, 200);
    const seen = await window();
    const written = path.join(record.workspaceFolder, `${token}.md`);
    const mine = seen.upstream.filter((r) => r.tag === token);
    const result = { reply: { content: reply.content, files: reply.files, status: reply.status, textIsTheLine: reply.text.trim() === token },
      workspaceFile: { exists: fs.existsSync(written), isTheLine: fs.existsSync(written) && fs.readFileSync(written, "utf8").trim() === token,
        ownedByNodeUser: fs.existsSync(written) && fs.statSync(written).uid === process.getuid!() },
      scripts: mine.map((r) => r.script), toolErrors: Math.max(0, ...mine.map((r) => r.toolErrors)),
      upstream: counted(seen.upstream.map((r) => `${r.method} ${r.path} ${r.credential} ${r.script}`)),
      relay: counted(seen.relay.map((l: Json) => `${l.relayId}/${l.relayCredentialKind} ${l.path} -> ${l.status ?? l.error} from ${l.peerNodeId === record.node.nodeId ? "the computer" : "another peer"}`)) };
    evidence("RLY-04", result);
    expect(result.reply).toEqual({ content: "done", files: 1, status: 200, textIsTheLine: true });
    expect(result.workspaceFile).toEqual({ exists: true, isTheLine: true, ownedByNodeUser: true });
    expect(result.scripts).toEqual(["task-write", "task-send", "task-done"]);
    expect(result.toolErrors).toBe(0);
    expect(result.relay).toEqual({ "anthropic/apiKey /v1/messages -> 200 from the computer": seen.upstream.length });
  }, VM_CASE);

  it("RLY-05 (AC-003): no key or owner credential reached the computer; destroying it leaves no container, peer or record", async () => {
    /** The synthetic key must be nowhere; the host's owner credential must not be in anything of the computer's. */
    const keys = provider.needles();
    expect(keys.length).toBeGreaterThan(0);
    const needles = [...keys, Buffer.from(node.node!.ownerCredential)];
    const hits = (buffer: Buffer, wanted: Buffer[] = needles) => wanted.some((n) => buffer.indexOf(n) !== -1);
    const overlap = Math.max(...needles.map((n) => n.length)) - 1;
    /** Streams the machine's `docker` output through every needle, keeping an overlap for a value split between chunks. */
    const scanCommand = (args: string[]) => new Promise<{ found: boolean; bytes: number }>((resolve, reject) => {
      const { command, env } = engineSpawn(engine().endpoint());
      const child = spawn(command, args, { env, stdio: ["ignore", "pipe", "ignore"] });
      let tail = Buffer.alloc(0);
      let found = false;
      let bytes = 0;
      child.stdout.on("data", (chunk: Buffer) => {
        bytes += chunk.length;
        const window = Buffer.concat([tail, chunk]);
        found ||= hits(window);
        tail = Buffer.from(window.subarray(Math.max(0, window.length - overlap)));
      });
      child.once("error", reject);
      child.once("close", () => resolve({ found, bytes }));
    });
    const scanFolder = (root: string, skip: string[] = [], wanted: Buffer[] = needles): { found: boolean; files: number } => {
      let found = false;
      let files = 0;
      const walk = (at: string) => {
        const st = fs.lstatSync(at);
        if (st.isDirectory()) { for (const entry of fs.readdirSync(at)) if (!(at === root && skip.includes(entry))) walk(path.join(at, entry)); return; }
        if (!st.isFile()) return;
        files += 1;
        found ||= hits(fs.readFileSync(at), wanted);
      };
      walk(root);
      return { found, files };
    };
    const container = `autobyteus-${record.computerId}`;
    const changed = (await docker("diff", container)).stdout.split("\n").filter((l) => /^[AC] /.test(l)).map((l) => l.slice(2));
    const mounts = (JSON.parse((await docker("inspect", container, "--format", "{{json .Mounts}}")).stdout) as Json[]).map((m) => m.Destination as string);
    const roots = [...new Set([...changed, ...mounts])].filter((p) => p && !/^\/(proc|sys|dev)(\/|$)/.test(p)).sort();
    const tops = roots.filter((p) => !roots.some((q) => q !== p && p.startsWith(`${q}/`)));
    const scans = {
      files: await scanCommand(["exec", container, "tar", "-cf", "-", "--ignore-failed-read", "-C", "/", ...tops.map((p) => p.slice(1))]),
      processes: await scanCommand(["exec", container, "sh", "-c",
        "for p in /proc/[0-9]*; do cat $p/environ 2>/dev/null; printf '\\n'; cat $p/cmdline 2>/dev/null; printf '\\n'; done"]),
      containerSettings: await scanCommand(["inspect", container]),
      workspace: scanFolder(record.workspaceFolder),
      runMemory: scanFolder(record.node.runMemoryFolder),
      hostData: scanFolder(node.dataRoot, ["vm", "extensions"], keys),
      hostNodeOutput: { found: hits(Buffer.from(node.node!.output()), keys) },
    };
    const destroyed = await node.callTool("destroy_computer", { computerId: record.computerId });
    createdIds.delete(record.computerId);
    const left = { container: (await docker("container", "inspect", container)).code === 0,
      peers: (await hostPeers()).filter((p) => p.computer === true).length, records: node.recordStates() };
    evidence("RLY-05", { roots: tops.length, scans, destroyed: destroyed.ok, left });
    expect(scans.files.bytes).toBeGreaterThan(1_000_000);
    expect(scans.processes.bytes).toBeGreaterThan(1_000);
    expect(Object.fromEntries(Object.entries(scans).map(([name, scan]) => [name, scan.found])))
      .toEqual({ files: false, processes: false, containerSettings: false, workspace: false, runMemory: false, hostData: false, hostNodeOutput: false });
    expect(destroyed.ok, destroyed.text).toBe(true);
    expect(left).toEqual({ container: false, peers: 0, records: [] });
  }, VM_CASE);

  it("RLY-06 (AC-011): a kept computer With AutoByteus answers relayed turns across its stop and the node's restart", async () => {
    const created = await node.rest("POST", "/computers", { name: "Lab", kind: "autobyteus", folders: [] });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    lab = created.body.computerId;
    createdIds.add(lab);
    const first = await keptReady(lab, "Lab starts");
    const address = String(first.nodeAddress);
    const port = Number(address.split(":")[1]);
    const code = await node.rest("POST", `/computers/${lab}/access-code`);
    const fields = JSON.parse(Buffer.from(String(code.body?.accessCode).slice("abps_".length), "base64url").toString("utf8")) as Json;
    const credential = String((await (await fetch(`http://${fields.address}/rest/node-access/setup-exchanges`, { method: "POST",
      headers: { "content-type": "application/json" }, body: JSON.stringify({ setupCode: fields.setupCode, desktopName: "keyless relay live e2e" }) })).json() as Json).credential ?? "");
    fields.setupCode = "";
    await nodeAnswers(port, credential);
    const paired = async () => ({
      host: (await hostPeers()).filter((p) => p.computer === true).map((p) => ({ name: p.name, paired: p.paired, sameNodeId: p.nodeId === first.nodeId })),
      lab: ((await nodeClient(`http://127.0.0.1:${port}`, credential).gql("{ peerNodes { name paired relation } }")).peerNodes as Json[]),
    });
    // SR-040/DEC-039 (autobyteus-344): a kept computer's node installs and updates its agent runtimes on its own
    // (computer-container-spec.ts's temporary-only switch is absent here). Record whether each one started,
    // finished or failed, and how long it took, from the same three stages already used for the relayed-turn
    // proof below - readiness and the relayed turns are never made to wait on this, only observed alongside them.
    const installWatchStart = Date.now();
    const runtimeInstall = async (label: string) => {
      const read = await nodeClient(`http://127.0.0.1:${port}`, credential).gql(
        "{ agentRuntimeInstallMode agentRuntimes { runtimeKind installed installedVersion operation { kind state command error } } }");
      return { label, elapsedMs: Date.now() - installWatchStart, mode: read.agentRuntimeInstallMode, rows: read.agentRuntimes };
    };
    const stages: Json[] = [];
    const stage = async (label: string) => {
      const entry = await keptReady(lab, label);
      await nodeAnswers(port, credential);
      stages.push({ label, nodeAddress: entry.nodeAddress, sameNodeId: entry.nodeId === first.nodeId, paired: await paired(),
        turn: await relayedTurn(port, credential, String(first.nodeId), label), runtimeInstall: await runtimeInstall(label) });
    };
    await stage("first start");
    expect((await node.rest("POST", `/computers/${lab}/stop`)).status).toBe(200);
    await until(async () => ((await node.rest("GET", "/computers")).body.computers as Json[]).find((e) => e.computerId === lab)?.state === "stopped", "Lab stops", 300_000, 500);
    expect((await node.rest("POST", `/computers/${lab}/start`)).status).toBeLessThan(300);
    await stage("after stop and start");
    const urlBeforeRestart = node.url;
    await node.halt("SIGTERM");
    // SR-039/DEC-038: the product's own host restart keeps its address (the desktop app's port is fixed); a kept
    // computer pairs only on its first start and keeps that address for every later relayed call (computer-kept.ts
    // :331-336), so this restart must bring the host back on the same port, not a fresh one, or the test would be
    // exercising a restart shape the product never produces.
    await node.start({}, { samePort: true });
    expect(node.url, "the restarted host's own address must equal the first one").toBe(urlBeforeRestart);
    expect((await node.rest("POST", `/computers/${lab}/start`)).status).toBeLessThan(300);
    await stage("after the node's restart");
    evidence("RLY-06", { kind: first.kind, stages, seam: seamLines().length });
    for (const entry of stages) {
      expect(entry, entry.label).toMatchObject({ nodeAddress: address, sameNodeId: true,
        paired: { host: [{ name: "Lab", paired: true, sameNodeId: true }], lab: [{ name: "host", paired: true, relation: "own" }] } });
      expectRelayed(entry.turn, entry.label);
    }
  }, VM_CASE);

  it("RLY-07: Remove deletes the machine and forgets the kept computer; the host's Docker was never called", async () => {
    const removed = await extensionMutation(node.url, "removeExtension", COMPUTER_ENGINE_ID);
    await until(async () => (await extensionItem(node.url, COMPUTER_ENGINE_ID))?.state === "notInstalled", "the engine is removed", 300_000);
    await until(() => machineProcesses().length === 0, "no machine process left", 120_000, 500);
    await until(() => node.recordStates().length === 0, "the kept computer is forgotten after Remove", 30_000, 50).catch(() => undefined);
    // engineRemoved() forgets the records, then removes each one's peer, in that same fire-and-forget background
    // task (computer-manager.ts:368-381, `void manager.engineRemoved()` at computer-composition.ts:98) - records
    // alone settling first does not mean the peer removal that follows it has also landed yet.
    await until(async () => (await hostPeers()).filter((p) => p.computer === true).length === 0,
      "the kept computer's peer is forgotten after Remove", 30_000, 200).catch(() => undefined);
    createdIds.delete(lab);
    const left = { records: node.recordStates(), peers: (await hostPeers()).filter((p) => p.computer === true).length,
      machineFolder: fs.existsSync(node.shortDir), extensionFolder: fs.existsSync(node.extensionFolder) };
    evidence("RLY-07", { errors: removed.errors ?? [], left, hostDockerCalls: node.hostDockerCalls() });
    expect(removed.errors ?? []).toEqual([]);
    expect(left).toEqual({ records: [], peers: 0, machineFolder: false, extensionFolder: false });
    expect(node.hostDockerCalls()).toEqual([]);
  }, VM_CASE);
});
