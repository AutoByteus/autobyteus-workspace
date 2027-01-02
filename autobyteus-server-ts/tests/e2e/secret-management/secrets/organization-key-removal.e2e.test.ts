import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { expect, it, vi } from "vitest";
import {
  executeGraphql, removeOwnedTestRuntime, startBuiltTestServer, testRuntimeRoot,
} from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { addKey, vaultRequest } from "../../helpers/key-vault.js";
import { startStandaloneAgent } from "../../helpers/delegated-copy-live-gate.js";
import { tokenUsageQueries } from "../../helpers/token-usage-graphql.js";
import { cannedStream } from "../../helpers/anthropic-stream.js";

// AC-116 on the node that owns the vault. Build the server first, Vitest under env -i. Loopback Messages SDK.
const ring = "provider.anthropic.api-key";
const model = "claude-sonnet-5-5";
type Agent = Awaited<ReturnType<typeof startStandaloneAgent>>;
type Page = { keyrings: Array<{ id: string; inUse: string | null; organizations: Array<{ id: string; label: string; key: unknown }> }> };

it("keeps a running run on its removed key, refuses a new one by name, and takes a new key for the same organization", async () => {
  const values = [0, 1].map(() => "synthetic-" + randomUUID());
  const runtimeRoot = path.join(testRuntimeRoot, "key-removal-" + randomUUID());
  const calls: number[] = [];
  const provider = createServer((request, response) => {
    request.resume();
    calls.push(values.findIndex(value => request.headers["x-api-key"] === value));
    response.writeHead(200, { "content-type": "text/event-stream" });
    response.end(cannedStream(model));
  });
  const agents: Agent[] = [];
  let node: Awaited<ReturnType<typeof startBuiltTestServer>> | undefined;
  try {
    await new Promise<void>(resolve => provider.listen(0, "127.0.0.1", resolve));
    node = await startBuiltTestServer({ runtimeRoot, environment: {
      ANTHROPIC_BASE_URL: "http://127.0.0.1:" + (provider.address() as AddressInfo).port,
      OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: "http://127.0.0.1:9",
    } });
    const url = node.serverUrl;
    const id = (await addKey(url, ring, values[0]!, "Company")).inUse!;
    const organization = "/keyrings/" + ring + "/organizations/" + id;
    const listed = async () => (await vaultRequest<Page>(url, "")).keyrings.find(item => item.id === ring);
    const graphql = <T>(query: string, variables?: Record<string, unknown>) => executeGraphql<T>(url, query, variables);
    const usage = tokenUsageQueries(graphql);
    await graphql('mutation{ensureProviderModelCatalog(providerId:"ANTHROPIC",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}');
    const start = async () => {
      const agent = await startStandaloneAgent({ url: new URL(url), graphql, name: "Removal" + randomUUID().slice(0, 8),
        workspaceRootPath: fs.mkdtempSync(path.join(runtimeRoot, "work-")), instructions: "Answer OK.", toolNames: [],
        launch: { runtimeKind: "autobyteus", model } });
      agents.push(agent);
      return agent;
    };
    const turn = async (agent: Agent) => {
      const before = calls.length;
      const from = agent.send("Answer OK.");
      const terminal = () => agent.frames.slice(from).find(frame => ["TURN_FAILED", "TURN_COMPLETED"].includes(frame.type));
      await vi.waitFor(() => expect(terminal()?.type).toBeDefined(), { timeout: 30_000 });
      return { frame: terminal()!, calls: calls.slice(before) };
    };
    const held = await start();
    expect(await turn(held)).toMatchObject({ frame: { type: "TURN_COMPLETED" }, calls: [0] });

    await vaultRequest(url, organization + "/key", "DELETE");
    expect(await listed()).toMatchObject({ inUse: id, organizations: [{ id, label: "Company", key: null }] });
    expect(await turn(held)).toMatchObject({ frame: { type: "TURN_COMPLETED" }, calls: [0] });
    const refused = await turn(await start());
    expect(refused).toMatchObject({ frame: { type: "TURN_FAILED",
      payload: { key_problem: { problem: "KEY_REMOVED", keyring: ring, label: "Company" } } }, calls: [] });
    expect(refused.frame.payload.message).toContain("Anthropic");
    expect(refused.frame.payload.message).toContain("Company");

    await vaultRequest(url, organization, "PATCH", { value: values[1] });
    expect(await listed()).toMatchObject({ inUse: id, organizations: [{ id, label: "Company" }] });
    const fresh = await start();
    expect(await turn(fresh)).toMatchObject({ frame: { type: "TURN_COMPLETED" }, calls: [1] });
    for (const agent of [held, fresh]) {
      expect((await usage.summaryOf(agent.runId)).runtimeModels[0]!.organization).toEqual({ id, label: "Company", state: "named" });
    }
    const output = node.output() + JSON.stringify(agents.map(agent => agent.frames));
    expect(values.some(value => output.includes(value))).toBe(false);
  } finally {
    try { for (const agent of agents) await agent.close(); } finally {
      await node?.stop();
      provider.close();
      await removeOwnedTestRuntime(runtimeRoot);
    }
  }
}, 240_000);
