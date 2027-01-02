import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { expect, it, vi } from "vitest";
import type { KeyringSummary } from "autobyteus-ts/secrets/shared-vault-messages.js";
import {
  executeGraphql, removeOwnedTestRuntime, startBuiltTestServer, testRuntimeRoot,
} from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { entry, labelledInstall, migrations, conversion } from "../../app-data-migrations/helpers/labelled-vault-install.js";
import { addKey, startSharingFixture, vaultRequest } from "../../helpers/key-vault.js";
import { startStandaloneAgent } from "../../helpers/delegated-copy-live-gate.js";
import { tokenUsageQueries } from "../../helpers/token-usage-graphql.js";
import { cannedStream } from "../../helpers/anthropic-stream.js";

// AC-110/111/116/117/120/122. Build server first, Vitest under env -i. Real HTTPS vault, loopback Messages SDK.
type Page = { keyrings: Array<KeyringSummary & { choice: string | null }> };
const ring = "provider.anthropic.api-key";
const model = "claude-sonnet-5-5";
const route = "/keyrings/" + ring;
type Agent = Awaited<ReturnType<typeof startStandaloneAgent>>;

it("upgrades a connected choice; running and new agents use the right key through exchange, removal and re-entry", async () => {
  const values = Array.from({ length: 4 }, () => "synthetic-" + randomUUID());
  const source = await startSharingFixture({ [ring]: values[0]! });
  const runtimeRoot = path.join(testRuntimeRoot, "shared-org-" + randomUUID());
  const calls: number[] = [];
  const provider = createServer((request, response) => {
    request.resume();
    calls.push(values.findIndex(value => request.headers["x-api-key"] === value));
    response.writeHead(200, { "content-type": "text/event-stream" });
    response.end(cannedStream(model));
  });
  const agents: Agent[] = [];
  try {
    await new Promise<void>(resolve => provider.listen(0, "127.0.0.1", resolve));
    const saved = await addKey(source.url, ring, values[1]!, "Company");
    const id = saved.organizations.find(item => item.label === "Company")!.id;
    expect(id).not.toBe(saved.inUse);
    const organization = route + "/organizations/" + id;
    const grant = fs.readFileSync(source.file, "utf8");
    await labelledInstall(runtimeRoot, [
      entry("vault.keyrings", '{"keyrings":{}}'),
      entry("vault.connection", JSON.stringify({ address: source.address, accessKey: grant,
        nodeName: "Owner", keyChoices: { [ring]: id } })),
    ]);
    const node = await startBuiltTestServer({ runtimeRoot, environment: {
      ANTHROPIC_BASE_URL: "http://127.0.0.1:" + (provider.address() as AddressInfo).port,
      OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: "http://127.0.0.1:9",
    } });
    try {
      const url = node.serverUrl;
      const check = async () => {
        const view = await vaultRequest<Page>(url, "/connection/check", "POST");
        const selected = view.keyrings.find(item => item.id === ring)!;
        expect(selected.choice).toBe(id);
        return selected.organizations.find(item => item.id === id);
      };
      expect((await migrations(url)).find(row => row.migrationId === conversion)?.status).toBe("SUCCEEDED");
      expect((await check())?.label).toBe("Company");
      const graphql = <T>(query: string, variables?: Record<string, unknown>) => executeGraphql<T>(url, query, variables);
      const usage = tokenUsageQueries(graphql);
      await graphql('mutation{ensureProviderModelCatalog(providerId:"ANTHROPIC",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}');
      const start = async () => {
        const agent = await startStandaloneAgent({ url: new URL(url), graphql, name: "Lifetime" + randomUUID().slice(0, 8),
          workspaceRootPath: fs.mkdtempSync(path.join(runtimeRoot, "work-")), instructions: "Answer OK.", toolNames: [],
          launch: { runtimeKind: "autobyteus", model } });
        agents.push(agent);
        return agent;
      };
      const turn = async (agent: Agent, expected: number | "removed") => {
        const before = calls.length;
        const from = agent.send("Answer OK.");
        const terminal = () => agent.frames.slice(from).find(frame => ["TURN_FAILED", "TURN_COMPLETED"].includes(frame.type));
        await vi.waitFor(() => expect(terminal()?.type).toBeDefined(), { timeout: 30_000 });
        expect(calls.slice(before)).toEqual(expected === "removed" ? [] : [expected]);
        if (expected === "removed") {
          expect(terminal()?.type).toBe("TURN_FAILED");
          expect(terminal()?.payload.key_problem).toMatchObject({ problem: "KEY_REMOVED", keyring: ring, label: "Company" });
          expect(terminal()?.payload.message).toContain("Anthropic");
          expect(terminal()?.payload.message).toContain("Company");
        } else expect(terminal()?.type).toBe("TURN_COMPLETED");
      };
      const held = await start();
      await turn(held, 1);
      await vaultRequest(source.url, organization, "PATCH", { value: values[2] });
      await check();
      await turn(await start(), 2);
      await turn(held, 1);
      await vaultRequest(source.url, organization + "/key", "DELETE");
      expect(await check()).toMatchObject({ label: "Company", key: null });
      await turn(held, 1);
      await turn(await start(), "removed");
      const payer = async (agent: Agent) => (await usage.summaryOf(agent.runId)).runtimeModels[0]!.organization;
      expect(await payer(held)).toEqual({ id, label: "Company", state: "named" });
      await vaultRequest(source.url, organization, "PATCH", { value: values[3] });
      expect((await check())?.key).toBeTruthy();
      const fresh = await start();
      await turn(fresh, 3);
      expect(await payer(fresh)).toEqual(await payer(held));
      await vaultRequest(source.url, organization + "/key", "DELETE");
      await vaultRequest(source.url, organization, "DELETE");
      const again = await addKey(source.url, ring, values[1]!, "Company");
      expect(again.organizations.find(item => item.label === "Company")!.id).not.toBe(id);
      expect(await check()).toBeUndefined();
      expect(await payer(held)).toEqual({ id, label: null, state: "removed" });
      const output = node.output() + JSON.stringify(agents.map(agent => agent.frames));
      expect([...values, grant].some(marker => output.includes(marker))).toBe(false);
      console.info("Provider credential ordinals (0 is the unchosen default):", calls.join(","));
    } finally {
      try { for (const agent of agents) await agent.close(); } finally { await node.stop(); }
    }
  } finally {
    provider.close();
    await source.close();
    await removeOwnedTestRuntime(runtimeRoot);
  }
}, 240_000);
