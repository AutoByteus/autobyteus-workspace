/** AC-006–008. Two built nodes, real native SDK transport to a loopback provider, no real keys. */
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import WebSocket from "ws";
import { expect, it, vi } from "vitest";
import {
  executeGraphql, removeOwnedTestRuntime, startBuiltTestServer, testRuntimeRoot,
} from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { addKey, startSharingFixture, vaultRequest } from "../../helpers/key-vault.js";
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";
import { cannedStream } from "../../helpers/anthropic-stream.js";

type Frame = { type: string; payload: Record<string, any> };
type Node = Awaited<ReturnType<typeof startBuiltTestServer>>;
const model = "claude-sonnet-5-5";
const ring = "provider.anthropic.api-key";

it("AC-006/007/008: cached while down, cold refusal, automatic recovery and one-minute revocation", async () => {
  const marker = "synthetic-remote-" + randomUUID();
  const fallback = "synthetic-unused-" + randomUUID();
  const calls: string[] = [];
  const provider = createServer((req, res) => {
    req.resume();
    const key = req.headers["x-api-key"];
    calls.push(key === marker ? "remote" : key === fallback ? "fallback" : "other");
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.end(cannedStream(model));
  });
  const workspaceRootPath = fs.mkdtempSync(path.join(os.tmpdir(), "vault-run-"));
  const runtimeRoot = path.join(testRuntimeRoot, "vault-cold-" + randomUUID());
  const source = await startSharingFixture({ [ring]: marker });
  let node: Node | undefined;
  let agentDefinitionId: string;
  const logs: string[] = [];
  const accessKey = fs.readFileSync(source.file, "utf8");
  const denyMarkers = (bytes: Buffer | string) => {
    for (const secret of [marker, fallback, accessKey.split(".")[0]!]) expect(bytes.includes(secret)).toBe(false);
  };
  const scan = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) scan(file);
      if (entry.isFile()) denyMarkers(fs.readFileSync(file));
    }
  };
  const start = () => startBuiltTestServer({ runtimeRoot, environment: {
    ANTHROPIC_BASE_URL: "http://127.0.0.1:" + (provider.address() as AddressInfo).port,
    OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: "http://127.0.0.1:9",
  } });
  const stop = async () => {
    if (!node) return;
    await node.stop();
    logs.push(node.output());
    node = undefined;
  };
  const run = async (problem?: string) => {
    const url = node!.serverUrl;
    const before = calls.length;
    const { createAgentRun } = await executeGraphql<{
      createAgentRun: { success: boolean; message: string; runId: string | null };
    }>(url,
      "mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}",
      { input: { agentDefinitionId, workspaceRootPath, llmModelIdentifier: model,
        runtimeKind: "autobyteus", autoExecuteTools: true } });
    expect(createAgentRun.success, createAgentRun.message).toBe(true);
    const id = createAgentRun.runId;
    const ws = new WebSocket(url.replace("http:", "ws:") + "/ws/agent/" + id);
    const frames: Frame[] = [];
    ws.on("message", data => frames.push(JSON.parse(data.toString())));
    try {
      await vi.waitFor(() => expect(frames.some(f => f.type === "CONNECTED")).toBe(true), { timeout: 15_000 });
      sendE2eSendMessageCommand(ws, { content: "Answer OK." });
      await vi.waitFor(() => expect(frames.some(f => f.type === "TURN_FAILED" || f.type === "TURN_COMPLETED")).toBe(true),
        { timeout: 25_000 });
      denyMarkers(JSON.stringify(frames));
      const failure = frames.find(f => f.type === "TURN_FAILED");
      expect(calls.slice(before)).toEqual(problem ? [] : ["remote"]);
      if (problem) {
        expect(failure?.payload.key_problem).toMatchObject({ problem, keyring: ring, vault: { address: source.address } });
        expect(failure?.payload.message).toContain(source.address);
      } else {
        expect(failure).toBeUndefined();
      }
    } finally {
      ws.close();
      await executeGraphql(url, "mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}", { id });
    }
  };
  try {
    await new Promise<void>(resolve => provider.listen(0, "127.0.0.1", resolve));
    node = await start();
    await addKey(node.serverUrl, ring, fallback);
    await vaultRequest(node.serverUrl, "/connection", "PUT", { address: source.address, accessKey });
    await executeGraphql(node.serverUrl,
      'mutation{ensureProviderModelCatalog(providerId:"ANTHROPIC",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}');
    const data = await executeGraphql<{ createAgentDefinition: { id: string } }>(node.serverUrl,
      "mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
      { input: { name: "VaultAgent" + randomUUID().slice(0, 8), role: "assistant", description: "Test",
        instructions: "Answer briefly", category: "runtime-e2e", toolNames: [], skillNames: [] } });
    agentDefinitionId = data.createAgentDefinition.id;
    await run();
    await source.pause();
    const check = await vaultRequest<{ vault: { state: string } }>(node.serverUrl, "/connection/check", "POST");
    expect(check.vault.state).toBe("NOT_REACHABLE");
    await run();
    await stop();
    node = await start();
    await run("VAULT_NOT_REACHABLE");
    await source.resume();
    await run();
    await vaultRequest(source.url, "/sharing/access-keys/" + source.grantId, "DELETE");
    // No Check/refresh on the connected node: exercise the real 60 s lifetime.
    await new Promise(resolve => setTimeout(resolve, 60_100));
    await run("ACCESS_KEY_REFUSED");
    await stop();
    for (const output of logs) denyMarkers(output);
    scan(runtimeRoot);
    scan(workspaceRootPath);
  } finally {
    try { await stop(); } finally {
      provider.close();
      await source.close();
      await removeOwnedTestRuntime(runtimeRoot);
      fs.rmSync(workspaceRootPath, { recursive: true, force: true });
    }
  }
}, 240_000);
