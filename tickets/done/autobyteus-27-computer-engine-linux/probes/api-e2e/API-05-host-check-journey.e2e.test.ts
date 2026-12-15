/**
 * autobyteus-27 API/E2E probe API-05 (AC-006 live; UC-002, REQ-002), temporary: the card's Install of the REAL Computer
 * Engine package on a host that lacks what the package cannot bring, through a test-owned BUILT node (this worktree's
 * `dist/app.js`), a test-signed catalog and the real host probe. The host state is made by
 * `probes/api-e2e/host-state-ns.sh`: this whole vitest process (node included) runs in a user+mount namespace where
 * only /dev/kvm, the QEMU and ssh programs or /etc/os-release look different.
 *
 * Steps: Install → Failed with exactly AB27_EXPECTED as the card's reason; nothing downloaded, no machine folder, no
 * Lima folder in the node's HOME, no Lima or QEMU process of this node; `create_computer` relays the reason
 * (COMPUTER_ENGINE_UNAVAILABLE); Install again fails the same way; the host's Docker is never called.
 *
 * Copied into `autobyteus-server-ts/tests/e2e/computers/` to run (imports are relative to there), removed afterwards:
 *   host-state-ns.sh <facts> -- env -i PATH=… HOME=<temp> TMPDIR=/tmp USER LOGNAME AB27_STATE=<label> \
 *     AB27_EXPECTED=<text> AB27_EVIDENCE_DIR=<dir> COMPUTER_ENGINE_LIVE_E2E_PACKAGE=<ext>/computer-engine \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/ab27-api05-probe.e2e.test.ts --no-watch
 */
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildTestPackage, type TestDescription } from "../../fixtures/extension-packages.js";
import { disposeHarness } from "../applications/helpers/listing-harness.js";
import { removeOwnedTestRuntime, startBuiltTestServer, testRuntimeRoot } from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import {
  COMPUTER_ENGINE_ID, TestExtensionCatalog, dockerCallsOf, extensionItem, extensionList, extensionMutation,
  recordingDockerShim, settledExtension,
} from "./helpers/test-engine.js";

type Json = Record<string, any>;
const STATE = process.env.AB27_STATE ?? "";
const EXPECTED = process.env.AB27_EXPECTED ?? "";
const EVIDENCE_DIR = process.env.AB27_EVIDENCE_DIR ?? "";
const PACKAGE = process.env.COMPUTER_ENGINE_LIVE_E2E_PACKAGE ?? "";
const FIXTURE = path.resolve(import.meta.dirname, "../../fixtures/agy-failure-cli.mjs");
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const tree = (root: string, depth = 4): string[] => {
  if (!fs.existsSync(root)) return [];
  const out: string[] = [];
  const walk = (dir: string, rel: string, d: number) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const name = rel ? `${rel}/${entry.name}` : entry.name;
      out.push(entry.isDirectory() ? `${name}/` : name);
      if (entry.isDirectory() && d > 1) walk(path.join(dir, entry.name), name, d - 1);
    }
  };
  walk(root, "", depth);
  return out.sort();
};

describe.skipIf(!(STATE && EXPECTED && PACKAGE))(`API-05 the card's Install on a host state: ${STATE}`, () => {
  const catalog = new TestExtensionCatalog();
  const runtimeRoot = path.join(testRuntimeRoot, `a05-${randomUUID().slice(0, 6)}`);
  const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "a05-home-")));
  const fixtures = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "a05-fixtures-")));
  const shim = recordingDockerShim(path.join(fixtures, "docker-bin"));
  const toolLog = path.join(fixtures, "agy-tool-calls.jsonl");
  let node: Awaited<ReturnType<typeof startBuiltTestServer>>;
  let url = "";
  let evaluator = "";

  const gql = async (query: string, variables: Json = {}) => {
    const response = await fetch(`${url}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as Json;
    if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((e: Json) => e.message).join("; ")}`);
    return body.data;
  };
  const tools = (): Json[] => fs.existsSync(toolLog) ? fs.readFileSync(toolLog, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
  const callTool = async (name: string, args: Json) => {
    const before = tools().length;
    const frames: Json[] = [];
    const ws = new WebSocket(`${url.replace("http", "ws")}/ws/agent/${evaluator}?access_token=${encodeURIComponent(node.ownerCredential)}`);
    ws.on("message", (data) => { try { frames.push(JSON.parse(String(data))); } catch { /* not a frame */ } });
    await new Promise((resolve, reject) => { ws.once("open", resolve); ws.once("error", reject); });
    const id = `a05-${randomUUID()}`;
    ws.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { message_id: id, dedupe_key: `agent_run_input:a05:${id}`,
      context_file_paths: [], image_urls: [], content: `CALL_TOOL:${JSON.stringify({ name, arguments: args })}` } }));
    const deadline = Date.now() + 120_000;
    while (!frames.some((f) => f.type === "TURN_COMPLETED" || (f.type === "ERROR" && f.payload?.error_effect !== "diagnostic")) && Date.now() < deadline) await wait(200);
    ws.close();
    const entry = tools().slice(before).filter((e) => e.name === name).at(-1);
    const mcp = entry?.result ?? null;
    let structured: Json | null = mcp?.structuredContent ?? null;
    if (!structured && typeof mcp?.content?.[0]?.text === "string") { try { structured = JSON.parse(mcp.content[0].text); } catch { structured = null; } }
    return { ok: Boolean(mcp) && !mcp.isError && !structured?.error, code: structured?.error?.code ?? null, message: structured?.error?.message ?? null };
  };
  const nodeProcesses = () => execFileSync("ps", ["-axww", "-o", "args="], { encoding: "utf8" }).split("\n")
    .filter((line) => line.includes(path.basename(runtimeRoot)) && /limactl|qemu-system|hostagent/.test(line));

  beforeAll(async () => {
    await catalog.start();
    node = await startBuiltTestServer({
      runtimeRoot,
      environment: { HOME: home, PATH: `${shim}:${process.env.PATH ?? "/usr/bin:/bin"}`, ANTIGRAVITY_CLI_COMMAND: FIXTURE,
        AGY_FAKE_CASE: "linked_skills", AGY_FAKE_TOOL_LOG: toolLog, ...catalog.nodeEnvironment(),
        // Prisma picks its engines from /etc/os-release too: a namespaced os-release (os=…) must reach only the part, so
        // the node gets this host's own engine pair (the variables the packaged app sets; src/startup/migrations.ts).
        PRISMA_QUERY_ENGINE_LIBRARY: process.env.AB27_PRISMA_QUERY_ENGINE_LIBRARY,
        PRISMA_SCHEMA_ENGINE_BINARY: process.env.AB27_PRISMA_SCHEMA_ENGINE_BINARY },
      timeoutMs: 180_000,
    });
    url = `http://127.0.0.1:${node.port}`;
    const definition = (await gql("mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }", {
      input: { name: `evaluator-${randomUUID().slice(0, 6)}`, role: "assistant", description: "ab27 API-05", instructions: "Answer in one short line.",
        category: "test", toolNames: ["create_computer", "run_in_computer", "destroy_computer"], skillNames: [] } })).createAgentDefinition.id;
    const created = (await gql("mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }", {
      input: { agentDefinitionId: definition, workspaceRootPath: home, llmModelIdentifier: "gemini-3.8-flash-low", autoExecuteTools: true,
        runtimeKind: "antigravity_cli", llmConfig: null } })).createAgentRun;
    if (!created.success) throw new Error(`evaluator run refused: ${created.message}`);
    evaluator = created.runId;
  }, 300_000);

  afterAll(async () => {
    if (EVIDENCE_DIR && node) {
      const lines = node.output().split("\n").map((l) => l.split(node.ownerCredential).join("<owner credential>"))
        .filter((l) => !/credential|token|secret|api.?key|setup.?code|password|pairing/i.test(l));
      fs.writeFileSync(path.join(EVIDENCE_DIR, `API-05-${STATE}-node-output.log`), `${lines.join("\n")}\n`);
    }
    await node?.stop().catch(() => undefined);
    await removeOwnedTestRuntime(runtimeRoot).catch(() => undefined);
    for (const dir of [home, fixtures]) fs.rmSync(dir, { recursive: true, force: true });
    await catalog.stop().catch(() => undefined);
    await disposeHarness().catch(() => undefined);
  }, 120_000);

  it(`${STATE}: Install fails before anything with the one step; create_computer relays it`, async () => {
    const description = JSON.parse(fs.readFileSync(path.join(PACKAGE, "extension.json"), "utf8")) as TestDescription;
    const files: Record<string, string> = {};
    for (const entry of fs.readdirSync(path.join(PACKAGE, "ui"))) files[`ui/${entry}`] = fs.readFileSync(path.join(PACKAGE, "ui", entry), "utf8");
    const built = await buildTestPackage({ description, serverSource: fs.readFileSync(path.join(PACKAGE, "server", "index.mjs"), "utf8"), files });
    catalog.publish([catalog.entry(description, built.bytes)]);
    const listed = await extensionList(url, true);
    const before = listed.extensions.find((item) => item.id === COMPUTER_ENGINE_ID);
    expect(listed.catalog).toBe("verified");
    expect(listed.platform).toBe("linux-x64");

    const rounds: Json[] = [];
    for (const round of ["Install", "Install again"]) {
      const started = Date.now();
      const answer = await extensionMutation(url, "installExtension", COMPUTER_ENGINE_ID);
      const seen: string[] = [];
      const item = await settledExtension(url, COMPUTER_ENGINE_ID, 120_000, seen);
      rounds.push({ round, mutationErrors: answer.errors ?? [], settledMs: Date.now() - started, progressSeen: seen,
        item: { state: item.state, failureMessage: item.failureMessage, message: item.message, ready: item.ready, installedVersion: item.installedVersion } });
      expect(item.state, round).toBe("failed");
      expect(item.failureMessage, round).toBe(EXPECTED);
    }
    const extensionTree = tree(path.join(runtimeRoot, "extensions"));
    const vmTree = tree(path.join(runtimeRoot, "vm"));
    const homeLima = [".lima", ".cache/lima"].filter((sub) => fs.existsSync(path.join(home, sub)));
    const processes = nodeProcesses();
    const refused = await callTool("create_computer", {});
    const records = (() => { const f = path.join(runtimeRoot, "computers", "computers.json"); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")).computers : []; })();
    const summary = { state: STATE, expected: EXPECTED, platform: listed.platform, catalog: listed.catalog,
      before: { state: before?.state, description: before?.description }, rounds, extensionTree, vmTree, homeLima, processes,
      createComputer: refused, records: records.length, hostDockerCalls: dockerCallsOf(shim), item: await extensionItem(url, COMPUTER_ENGINE_ID) };
    if (EVIDENCE_DIR) fs.writeFileSync(path.join(EVIDENCE_DIR, `API-05-${STATE}.json`), `${JSON.stringify(summary, null, 2)}\n`);

    expect(extensionTree.filter((entry) => /(^|\/)(downloads|lima|home|images)(\/|$)/.test(entry)), "nothing downloaded or unpacked").toEqual([]);
    expect(vmTree, "no machine folder").toEqual([]);
    expect(homeLima, "nothing in the node's ~/.lima or ~/.cache/lima").toEqual([]);
    expect(processes, "no Lima or QEMU process of this node").toEqual([]);
    expect(refused.ok).toBe(false);
    expect(refused.code).toBe("COMPUTER_ENGINE_UNAVAILABLE");
    expect(refused.message).toContain(EXPECTED.replace(/\.$/, ""));
    expect(records).toEqual([]);
    expect(dockerCallsOf(shim)).toEqual([]);
  }, 600_000);
});
