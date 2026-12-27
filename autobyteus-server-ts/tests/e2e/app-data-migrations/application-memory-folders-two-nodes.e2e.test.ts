import { createHash, randomUUID } from "node:crypto";
import { existsSync, readFileSync, readdirSync, type Dirent } from "node:fs";
import fs from "node:fs/promises";
import net from "node:net";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildConfigurationProbePackage } from "../../fixtures/application-configuration/build-package.mjs";
import { readParticipantMessages, type ParticipantMessage } from "../../helpers/collaboration-participant-messages.js";
import type { Rec } from "../helpers/collaboration-root-harness.js";
import { callTool, createRoot, killBuiltStudios, managerOf, MODEL, startBuiltStudio, until, type BuiltStudio, type Root } from "../helpers/built-studio-roots.js";
import { pairNodes } from "../helpers/pair-nodes.js";
import { builtFileSetting } from "../helpers/released-build-gate.js";

// An application's run on one of two paired nodes, across the update of that node (autobyteus-978 UC-013, UC-009,
// UC-010; AC-008, AC-010). Both nodes run a RELEASED build. The user starts an application's agent on node A; it
// delegates to a shared agent of node B and gets a file back; it also keeps a knowledge note. Node A syncs its memory
// to node B. Node A alone is then updated to THIS build. The received file opens from the old conversation, a new
// exchange works, a shared agent on node A gets platform memory, the next Sync uploads each moved run under the
// same path (only corrected files again), and a paired phone reads the moved files but not the application's own.
// Only the model is scripted (the scripted AGY CLI): every step goes through the public surfaces and the agents' own
// tools. Gated: APPLICATION_MEMORY_UPGRADE_BASE_APP and a current build, as the one-node suites here. Run:
//   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" APPLICATION_MEMORY_UPGRADE_BASE_APP=<path> \
//     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/app-data-migrations/application-memory-folders-two-nodes.e2e.test.ts --no-watch
const BASE_APP = builtFileSetting(process.env.APPLICATION_MEMORY_UPGRADE_BASE_APP);
const THIS_APP = builtFileSetting(path.resolve("dist/app.js"));
const AGY = path.resolve("tests/fixtures/agy-failure-cli.mjs");
const PROBE = "configuration-probe";
const SOURCE_ID = "application-memory-source";
const RESTORE_WRITES = ["run_metadata.json", "agy-project/.agents/mcp_config.json"];
/** The files of a run whose stored paths the data contract 9.1 has the update correct. */
const CORRECTED_FILES = /^(working_context_snapshot\.json|raw_traces_.*\.jsonl|(team_)?communication_messages_.*\.jsonl|file_changes\.json)$/;

const entriesOf = (dir: string): Dirent[] => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true, recursive: true }) : []);
const filesOf = (dir: string): string[] => entriesOf(dir).filter((entry) => entry.isFile()).map((entry) => path.join(entry.parentPath, entry.name)).sort();
const filesUnder = (dir: string): Record<string, string> => Object.fromEntries(filesOf(dir)
  .map((file) => [path.relative(dir, file), createHash("sha256").update(readFileSync(file)).digest("hex")]));
const freePort = () => new Promise<number>((resolve, reject) => {
  const server = net.createServer();
  server.once("error", reject);
  server.listen(0, "127.0.0.1", () => { const { port } = server.address() as net.AddressInfo; server.close(() => resolve(port)); });
});

type Node = { root: string; port: number; server: BuiltStudio | null };

describe.skipIf(!BASE_APP || !THIS_APP)("an application's run on two paired nodes, across one node's update (autobyteus-978 UC-013)", () => {
  let workRoot = "";
  let workspace = "";
  const alpha: Node = { root: "", port: 0, server: null };
  const beta: Node = { root: "", port: 0, server: null };
  let run: Root;
  let remoteRunId = "";
  let ownNote = "";
  let received = "";
  let publisherAddress = "";
  let localHelperId = "";
  let syncedBefore: Record<string, string> = {};
  let sourceBefore: Record<string, string> = {};
  let changedByStop: string[] = [];
  const released: Array<{ messageId: string; path: string; content: string }> = [];

  const env = () => ({ ANTIGRAVITY_CLI_COMMAND: AGY, RUN_AGY_FAILURE_E2E: "1", AGY_FAKE_CASE: "linked_skills", AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "",
    OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: "http://127.0.0.1:9" });
  const address = (node: Node) => `http://127.0.0.1:${node.port}`;
  const start = async (node: Node, app?: string) => {
    node.server = await startBuiltStudio(node.root, { ...env(), AUTOBYTEUS_SERVER_HOST: address(node) }, app, node.port);
  };
  const gql = (node: Node) => <T = any>(query: string, variables?: Rec) => node.server!.gql<T>(query, variables);
  const memory = (...parts: string[]) => path.join(alpha.root, "memory", ...parts);
  const applicationMemory = (...parts: string[]) => path.join(alpha.root, "applications", PROBE, "memory", ...parts);
  const hub = (...parts: string[]) => path.join(beta.root, "memory", "imports", SOURCE_ID, ...parts);
  const call = async (name: string, args: Rec): Promise<Rec> => {
    const manager = await managerOf(alpha.server!, run);
    try { return await manager.call(name, args); } finally { manager.close(); }
  };
  const messages = (): Promise<ParticipantMessage[]> => readParticipantMessages(gql(alpha), { rootKind: "agent", rootRunId: run.rootId, agentRunId: run.rootId });
  const referenceRoute = (messageId: string, filePath: string) => `/rest/collaboration-messages/agent/${run.rootId}/messages/${messageId}/references/`
    + `${createHash("sha256").update(`${messageId}\0${filePath}`).digest("hex")}/content`;
  const openedReferences = async () => {
    const out: Array<{ messageId: string; path: string; content: string }> = [];
    for (const message of await messages()) {
      for (const file of message.referenceFiles) {
        const response = await fetch(`${alpha.server!.url}${referenceRoute(message.messageId, file)}`);
        const content = await response.text();
        expect(response.status, `${file}: ${content}`).toBe(200);
        out.push({ messageId: message.messageId, path: file, content });
      }
    }
    return out;
  };
  /** Alpha's agent asks beta's agent to send `file` back to it; returns when the file has arrived at `runFolder`. */
  const exchange = async (file: string, content: string, runFolder: string) => {
    const source = path.join(beta.root, "temp_workspace", file);
    await fs.mkdir(path.dirname(source), { recursive: true });
    await fs.writeFile(source, content);
    const reply = callTool("send_message_to", { target_agent_run_id: run.rootId, node: "alpha-node", content: `Here is ${file}.`, reference_files: [source] });
    const sent = await call("send_message_to", { target_agent_run_id: remoteRunId, node: "beta-node", content: reply });
    expect(sent.accepted, JSON.stringify(sent)).toBe(true);
    const arrived = path.join(runFolder, "received_files", remoteRunId, file);
    await until(() => existsSync(arrived) && readFileSync(arrived, "utf8") === content, `${file} arrived at ${arrived}`, 120_000);
    await until(async () => (await messages()).some((message) => message.referenceFiles.includes(arrived)), `the message naming ${file}`, 60_000);
    return arrived;
  };
  const sync = async () => (await alpha.server!.gql("mutation{startMemorySync{scannedFiles changedFiles unchangedFiles failedFiles deferredFiles}}")).startMemorySync as Rec;
  /** A node's platform and application memory files by their place below a memory home, as Sync names them. */
  const syncedPaths = () => Object.fromEntries(filesOf(hub()).map((file) => [path.relative(hub(), file), createHash("sha256").update(readFileSync(file)).digest("hex")]));

  beforeAll(async () => {
    const tmpRoot = path.resolve("tests/.tmp");
    await fs.mkdir(tmpRoot, { recursive: true });
    workRoot = await fs.realpath(await fs.mkdtemp(path.join(tmpRoot, "app-memory-nodes-")));
    workspace = path.join(workRoot, "workspace");
    await fs.mkdir(workspace, { recursive: true });
    for (const [node, name] of [[alpha, "alpha"], [beta, "beta"]] as const) {
      node.root = path.join(workRoot, name);
      node.port = await freePort();
      await fs.mkdir(path.join(node.root, "home"), { recursive: true });
      await fs.writeFile(path.join(node.root, ".env"), `APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=${address(node)}\n`);
      await start(node, BASE_APP);
    }
    await pairNodes({ granter: { gql: gql(beta), address: address(beta) }, asker: { gql: gql(alpha), address: address(alpha) },
      granterName: "beta-node", askerName: "alpha-node" });

    const launch = { runtimeKind: "antigravity_cli", llmModelIdentifier: MODEL, llmConfig: null };
    const define = async (node: Node, name: string, toolNames: string[]) => (await node.server!.gql(
      "mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
      { input: { name, role: "assistant", description: name, instructions: "Follow the request.", toolNames, defaultLaunchConfig: launch } })).createAgentDefinition.id as string;
    await define(beta, "Publisher", ["send_message_to"]);
    localHelperId = await define(alpha, "Local Helper", []);

    // The application's own agent, with the tools to ask another agent.
    const built = buildConfigurationProbePackage({ destination: path.join(workRoot, "package"), agent: true });
    const config = path.join(built.applicationRoot, "agents", "probe-solo", "agent-config.json");
    const agentConfig = JSON.parse(await fs.readFile(config, "utf8")) as Rec;
    agentConfig.toolNames = ["delegate_task", "send_message_to", "list_available_agents"];
    await fs.writeFile(config, JSON.stringify(agentConfig, null, 2));
    await alpha.server!.gql("mutation($input:ImportApplicationPackageInput!){importApplicationPackage(input:$input){packageId}}",
      { input: { sourceKind: "LOCAL_PATH", source: built.packageRoot } });
    const solo = ((await alpha.server!.gql("{agentDefinitions{id name}}")).agentDefinitions as Rec[]).find((d) => d.name === "Probe Solo")!.id as string;

    // The user starts the application's agent from the Agents page.
    run = await createRoot(alpha.server!, "agent", { manager: solo }, workspace);
    const offered = await call("list_available_agents", { node: "beta-node" });
    publisherAddress = String((JSON.stringify(offered).match(/\/publisher[^"\\]*/) ?? [""])[0]);
    expect(publisherAddress, JSON.stringify(offered)).toContain("/publisher");
    const delegated = await call("delegate_task", { node: "beta-node", recipient_address: publisherAddress, description: "Wait for the next message." });
    expect(delegated.delegated, JSON.stringify(delegated)).toBe(true);
    remoteRunId = String(delegated.target_agent_run_id);

    // The note the agent keeps in the folder its prompt names.
    const prompt = filesOf(memory("agents", run.rootId)).filter((file) => path.basename(file) === "agent.md").map((file) => readFileSync(file, "utf8")).join("\n");
    const folder = new RegExp(`${memory("semantic")}/[A-Za-z0-9_.%#-]+`).exec(prompt)![0].replace(/\.+$/, "");
    ownNote = path.join(folder, "lead-sources.md");
    await fs.mkdir(folder, { recursive: true });
    await fs.writeFile(ownNote, "Lead sources the application's agent learned.\n");
    received = await exchange("report.md", "Report from beta, before the update.\n", memory("agents", run.rootId));
    released.push(...await openedReferences());

    // Memory Sync from alpha to beta.
    const hubConfig = await beta.server!.gql("mutation($input:UpdateMemoryHubConfigInput!){updateMemoryHubConfig(input:$input){oneTimePlaintextToken}}",
      { input: { enabled: true, advertisedHubBaseUrl: address(beta) } });
    await alpha.server!.gql("mutation($input:UpdateMemorySyncSourceConfigInput!){updateMemorySyncSourceConfig(input:$input){source{enabled}}}",
      { input: { enabled: true, memorySyncSourceId: SOURCE_ID, displayName: "alpha", hubBaseUrl: address(beta),
        hubToken: hubConfig.updateMemoryHubConfig.oneTimePlaintextToken, backgroundEnabled: false, batchSize: 25 } });
    await new Promise((resolve) => setTimeout(resolve, 3_000));
    const first = await sync();
    console.log(`sync on the released node: ${JSON.stringify(first)}`);
    expect(first.failedFiles).toBe(0);
    syncedBefore = syncedPaths();
    const atSync = filesUnder(memory());
    await alpha.server!.stop();
    alpha.server = null;
    // What the released node itself still wrote while stopping is not the update's doing.
    sourceBefore = filesUnder(memory());
    changedByStop = Object.keys(sourceBefore).filter((file) => sourceBefore[file] !== atSync[file]);
  }, 900_000);

  afterAll(async () => {
    await alpha.server?.stop().catch(() => undefined);
    await beta.server?.stop().catch(() => undefined);
    killBuiltStudios();
    if (workRoot && process.env.APPLICATION_MEMORY_UPGRADE_KEEP !== "1") await fs.rm(workRoot, { recursive: true, force: true });
  }, 60_000);

  it("the released node received the file into the run in the platform's memory, and synced it", () => {
    expect(received.startsWith(memory("agents", run.rootId)), received).toBe(true);
    expect(released.map((file) => path.basename(file.path))).toEqual(["report.md"]);
    expect(Object.keys(syncedBefore).filter((file) => file.startsWith(path.join("agents", run.rootId))), Object.keys(syncedBefore).join("\n")).not.toHaveLength(0);
  });

  it("opens the received file from the old conversation after the update (UC-013, AC-008)", async () => {
    await start(alpha);
    expect(existsSync(memory("agents", run.rootId))).toBe(false);
    const now = await openedReferences();
    expect(now).toEqual(released.map((file) => ({ ...file, path: file.path.replace(memory(), applicationMemory()) })));
    console.log(`reference files after the update: ${now.map((file) => path.relative(alpha.root, file.path)).join(", ")}`);
  }, 600_000);

  it("uploads each moved run under the same path, and only its corrected files again (UC-009, AC-010)", async () => {
    await new Promise((resolve) => setTimeout(resolve, 3_000));
    const moved = filesUnder(applicationMemory("agents", run.rootId));
    const beforeMove = Object.fromEntries(Object.entries(sourceBefore).filter(([file]) => file.startsWith(path.join("agents", run.rootId) + path.sep))
      .map(([file, hash]) => [path.relative(path.join("agents", run.rootId), file), hash]));
    const corrected = Object.keys(moved).filter((file) => moved[file] !== beforeMove[file]);
    const result = await sync();
    const after = syncedPaths();
    const added = Object.keys(after).filter((file) => !(file in syncedBefore));
    const changed = Object.keys(after).filter((file) => file in syncedBefore && after[file] !== syncedBefore[file]);
    console.log(`sync after the update: ${JSON.stringify(result)}; corrected in the run: ${corrected.join(", ")}; written by the released node while stopping: ${changedByStop.join(", ") || "nothing"}; changed at the hub: ${changed.join(", ")}; added: ${added.join(", ")}`);
    expect(result.failedFiles).toBe(0);
    expect(Object.keys(after).filter((file) => file.split(path.sep)[0] === "applications"), "the hub's paths are unchanged in kind").toEqual([]);
    expect(Object.keys(syncedBefore).filter((file) => !(file in after))).toEqual([]);
    for (const file of changed.filter((name) => name.startsWith(path.join("agents", run.rootId)))) {
      if (!changedByStop.includes(file)) expect(corrected, file).toContain(path.relative(path.join("agents", run.rootId), file));
    }
    // The update rewrites only the files the data contract 9.1 names and moves everything else as it was. The restored
    // run itself then records its new folder (`run_metadata.json`) and its new tool address (AGY's `mcp_config.json`).
    expect(corrected).toContain("communication_messages_active.jsonl");
    for (const file of corrected) {
      if (!RESTORE_WRITES.includes(file.split(path.sep).join("/"))) expect(path.basename(file), file).toMatch(CORRECTED_FILES);
    }
  }, 600_000);

  it("receives a new file into the application's run folder; the other node's agent keeps platform memory (UC-013)", async () => {
    const arrived = await exchange("report-2.md", "Report from beta, after the update.\n", applicationMemory("agents", run.rootId));
    expect((await openedReferences()).map((file) => path.basename(file.path)).sort()).toEqual(["report-2.md", "report.md"]);
    expect(existsSync(memory("agents", run.rootId)), arrived).toBe(false);
    expect(existsSync(path.join(beta.root, "memory", "agents", remoteRunId)), "beta keeps its run in its platform memory").toBe(true);
  }, 600_000);

  it("puts a shared agent it delegates to on the same node in the platform's memory (UC-013, REQ-002)", async () => {
    const offered = await call("list_available_agents", {});
    const helper = String((JSON.stringify(offered).match(/\/local_helper[^"\\]*/) ?? [""])[0]);
    expect(helper, `${JSON.stringify(offered)} ${localHelperId}`).toContain("/local_helper");
    const delegated = await call("delegate_task", { recipient_address: helper, description: "Note the time." });
    expect(delegated.delegated, JSON.stringify(delegated)).toBe(true);
    const helperRun = String(delegated.target_agent_run_id);
    await until(() => existsSync(memory("agents", helperRun)) || existsSync(applicationMemory("agents", helperRun)), "the helper's run folder", 60_000);
    expect(existsSync(memory("agents", helperRun)), "the shared agent's run is the platform's").toBe(true);
    expect(existsSync(applicationMemory("agents", helperRun))).toBe(false);
  }, 600_000);

  it("lets a paired phone read the moved files, and not the application's own (UC-010, AC-010)", async () => {
    const owner = async (route: string, body: unknown, method = "POST") => {
      const response = await fetch(`${address(alpha)}${route}`, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      expect(response.status, `${route}: ${await response.clone().text()}`).toBeLessThan(300);
      return await response.json() as Rec;
    };
    await owner("/rest/remote-access/settings", { phoneAccessEnabled: true }, "PUT");
    const session = await owner("/rest/remote-access/pairing-sessions",
      { connectionWay: "tailscale", serverBaseUrl: "https://desktop.tailnet.ts.net/mobile", serverName: "Application memory" });
    const exchanged = await owner("/rest/remote-access/pairing-exchanges", { pairingCode: session.payload.pairingCode,
      serverBaseUrl: String(session.mobileUrl).split("?", 1)[0], deviceName: `phone-${randomUUID().slice(0, 8)}` });
    const phone = String(exchanged.credential);
    expect(phone.startsWith("mra_")).toBe(true);
    const read = (file: string) => fetch(`${address(alpha)}/rest/node-files/content?path=${encodeURIComponent(file)}`, { headers: { authorization: `Bearer ${phone}` } });
    const runFolder = applicationMemory("agents", run.rootId);
    const note = ownNote.replace(memory(), applicationMemory());
    for (const file of [path.join(runFolder, "received_files", remoteRunId, "report.md"), note, path.join(runFolder, "raw_traces_active.jsonl")]) {
      const answer = await read(file);
      expect(answer.status, `${file}: ${await answer.clone().text()}`).toBe(200);
      expect(await answer.text()).toBe(readFileSync(file, "utf8"));
    }
    const applicationRoot = path.join(alpha.root, "applications", PROBE);
    // One file in each folder of the application's own, whatever this small application wrote there.
    for (const folder of ["db", "logs", "runtime"]) {
      await fs.mkdir(path.join(applicationRoot, folder), { recursive: true });
      await fs.writeFile(path.join(applicationRoot, folder, "closed-to-phones.txt"), folder);
    }
    const closed = [...filesOf(applicationRoot).filter((file) => !file.startsWith(applicationMemory()) && !file.startsWith(path.join(applicationRoot, "workspace"))),
      ...filesOf(path.join(alpha.root, "applications", "_global"))];
    expect(closed.map((file) => path.relative(applicationRoot, file).split(path.sep)[0])).toEqual(expect.arrayContaining(["db", "logs", "runtime"]));
    for (const file of closed) {
      const answer = await read(file);
      expect({ file: path.relative(alpha.root, file), status: answer.status, code: (await answer.json() as Rec).code })
        .toEqual({ file: path.relative(alpha.root, file), status: 403, code: "NODE_FILE_CLOSED_TO_PHONE" });
    }
    console.log(`phone: 3 moved files opened; ${closed.length} files of the application's own refused (${[...new Set(closed.map((file) =>
      path.relative(alpha.root, file).split(path.sep).slice(0, 3).join("/")))].join(", ")})`);
  }, 600_000);
});
