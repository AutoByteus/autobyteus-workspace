/**
 * C11/SR-035. Only the provider's final HTTP response is scripted. Run a real
 * application backend and query its stream, binding and conversation as the app.
 * A separate built vault holds a labelled key; application code must never learn
 * that label, the vault, or the provider's private diagnostic.
 */
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID } from "../../../fixtures/application-configuration/build-package.mjs";
import { startStudioE2eRuntimeServer } from "../../helpers/studio-runtime-test-server.js";
import { openFixtureKeyrings } from "../../helpers/test-keyrings.js";
import { addKey, startSharingFixture, vaultRequest } from "../../helpers/key-vault.js";

type Json = Record<string, any>;
const ring = "provider.anthropic.api-key";
const label = "private-label-" + randomUUID();
const marker = "synthetic-" + randomUUID();
const diagnostic = "provider-private-" + randomUUID();
const safe = "The Anthropic key can't be used. The owner of this AutoByteus can fix it in Settings → Key Vault.";

const backend = `import base from "./base.mjs";
const events = new Map();
export default {
  ...base, queries: {
    ...base.queries,
    launch: async (input, context) => {
      const start = input.team ? base.queries.launchProbeRun : base.queries.launchProbeAgentRun;
      try { return await start(input, context); }
      catch (error) { return { refusal: error.message, code: error.code ?? null }; }
    },
    inspect: async ({ bindingId }, context) => {
      const binding = await context.agentExecution.get(bindingId);
      return { status: binding.status, lastErrorMessage: binding.lastErrorMessage ?? null, events: events.get(bindingId) ?? [] };
    },
    watch: async (address, context) => {
      const list = [];
      events.set(address.bindingId, list);
      await context.agentExecution.subscribeEventStream(address, {
        onEvent: async event => { list.push(event.event); },
        onClosed: async () => {},
        onError: async error => { list.push({ type: "SUBSCRIPTION_ERROR", message: error.message }); },
      });
      return { watching: true };
    },
    send: async (address, context) => {
      await context.agentExecution.sendInput({ address, input: { text: "Later input" } });
      return { sent: true };
    },
    resume: async (input, context) => context.agentExecution.continueTurn(input),
    stop: async ({ bindingId }, context) => ({ stopped: (await context.agentExecution.shutDownIfIdle(bindingId)).shutDown }),
    reopen: async ({ bindingId }, context) => ({ status: (await context.agentExecution.reopen(bindingId)).status }),
  },
};`;

describe("C11 application key failures through Studio", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "app-key-problem-"));
  const original = globalThis.fetch;
  let sharing: Awaited<ReturnType<typeof startSharingFixture>>;
  let studio: Awaited<ReturnType<typeof startStudioE2eRuntimeServer>>;
  let closeKeys: (() => Promise<void>) | undefined;
  let page: string;
  let requests = 0;
  let active: string | null = null;

  const request = async (route: string, body?: unknown): Promise<Json> => {
    const reply = await fetch(studio.mainUrl.origin + route, body === undefined ? {} : {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
    });
    const text = await reply.text();
    if (route.startsWith("/rest/") && page && route.startsWith("/rest" + page)) {
      for (const secret of [label, marker, diagnostic, sharing.address, "key_problem", "keyProblem"]) {
        expect(text.includes(secret), "application response contains private key information: " + route.split("?")[0]!.split("/").at(-1)).toBe(false);
      }
    }
    const result = text ? JSON.parse(text) : {};
    expect(reply.status, result.message ?? result.error?.code).toBe(200);
    return result;
  };
  const gql = async (query: string, variables: Json = {}) => {
    const answer = await request("/graphql", { query, variables });
    expect(answer.errors).toBeUndefined();
    return answer.data as Json;
  };
  const q = async (name: string, input: Json) =>
    (await request("/rest" + page + "/backend/queries/" + name, { input })).result as Json;

  const select = async (enabled: boolean) => {
    if (enabled && !active) {
      const saved = await addKey(sharing.url, ring, marker, label);
      active = saved.organizations.find(key => key.label === label)!.id;
      await vaultRequest(sharing.url, "/keyrings/" + ring + "/in-use", "PUT", { organizationId: active });
    } else if (!enabled && active) {
      await vaultRequest(sharing.url, "/keyrings/" + ring + "/organizations/" + active, "DELETE");
      active = null;
    }
    await vaultRequest(studio.mainUrl.origin, "/connection/check", "POST");
  };

  beforeAll(async () => {
    fs.writeFileSync(path.join(root, ".env"), "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n");
    appConfigProvider.config.setCustomAppDataDir(root);
    closeKeys = await openFixtureKeyrings();
    sharing = await startSharingFixture({});
    studio = await startStudioE2eRuntimeServer();
    globalThis.fetch = async (input, init) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      if (url.hostname !== "api.anthropic.com") return original(input, init);
      const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
      if (headers.get("x-api-key") !== marker) throw new Error("Unexpected provider credential");
      requests++;
      return Response.json({ type: "error", error: { type: "authentication_error", message: diagnostic } }, { status: 401 });
    };
    await vaultRequest(studio.mainUrl.origin, "/connection", "PUT", {
      address: sharing.address, accessKey: fs.readFileSync(sharing.file, "utf8"),
    });
    await select(true);
    await gql('mutation { ensureProviderModelCatalog(providerId:"ANTHROPIC",runtimeKind:"autobyteus"){llmModels{modelIdentifier}} }');
    const built = buildConfigurationProbePackage({ destination: path.join(root, "package"), agent: true,
      runtimeKind: "autobyteus", model: "claude-sonnet-5-5" });
    const dist = path.join(built.applicationRoot, "backend", "dist");
    fs.renameSync(path.join(dist, "entry.mjs"), path.join(dist, "base.mjs"));
    fs.writeFileSync(path.join(dist, "entry.mjs"), backend);
    await gql("mutation($input:ImportApplicationPackageInput!){importApplicationPackage(input:$input){packageId}}",
      { input: { sourceKind: "LOCAL_PATH", source: built.packageRoot } });
    const apps = (await gql("{listApplications{id localApplicationId}}")).listApplications as Json[];
    const id = apps.find(app => app.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID)!.id;
    const base = "/rest/applications/" + encodeURIComponent(id);
    await request(base + "/backend/ensure-ready", {});
    page = (await request(base + "/page")).pagePath;
  }, 150_000);

  afterAll(async () => {
    globalThis.fetch = original;
    try {
      await studio?.fastify.close();
    } finally {
      await closeKeys?.();
      await sharing?.close();
      fs.rmSync(root, { force: true, recursive: true });
    }
  }, 120_000);

  for (const kind of ["agent", "team member"]) {
    for (const reason of ["refused", "missing"]) {
      it(kind + ": " + reason + " on first and later inputs, Continue and reopen", async () => {
        await select(true);
        const start = requests;
        const team = kind === "team member";
        const { bindingId, refusal, code } = await q("launch", { team, deferInput: reason === "missing",
          text: "First input", launchRequestId: randomUUID(),
        });
        expect(refusal, code ?? "launch").toBeUndefined();
        const memberAddress = team ? "/probe" : null;
        const address = { bindingId, memberAddress };
        const read = () => request("/rest" + page + "/agent-conversations/" + encodeURIComponent(bindingId) +
          "?version=2" + (team ? "&member=%2Fprobe" : ""));
        const until = async (count: number) => {
          let turnId = "";
          await vi.waitFor(async () => {
            const rows = (await read()).entries.filter((row: Json) => row.kind === "TURN_FAILURE");
            expect(rows).toHaveLength(count);
            expect(rows.map((row: Json) => row.message)).toEqual(Array(count).fill(safe));
            turnId = rows[count - 1].turnId;
            expect(turnId).toBeTruthy();
          }, { interval: 200, timeout: 15_000 });
          return turnId;
        };
        if (reason === "missing") {
          // Lose the key between attach and first input: the turn has to say it.
          await select(false);
          await q("send", address);
        }
        await until(1);
        await vi.waitFor(async () => {
          expect(await q("inspect", { bindingId })).toMatchObject({ status: "FAILED", lastErrorMessage: safe });
        }, { interval: 150, timeout: 5_000 });
        await q("watch", address);
        await q("send", address);
        const turnId = await until(2);
        await q("resume", { address, turnId });
        await until(3);
        const observed = await q("inspect", { bindingId });
        expect(observed.events.filter((e: Json) => e.type === "ERROR").map((e: Json) => e.message)).toEqual([safe, safe]);
        expect(requests - start).toBe(reason === "refused" ? 3 : 0);
        expect(await q("stop", { bindingId })).toEqual({ stopped: true });
        await q("reopen", { bindingId });
        await until(3);
      }, 120_000);
    }
  }
});
