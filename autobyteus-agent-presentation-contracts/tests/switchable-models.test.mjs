import test from "node:test";
import assert from "node:assert/strict";
import { switchableModels } from "../dist/index.js";

const reading = {
  agentRuntimes: [
    { runtime: "codex_app_server", models: [{ id: "gpt-a", name: "GPT A" }, { id: "gpt-b", name: "GPT B", blocked: { until: null, by: "weekly" } }] },
    { runtime: "claude_agent_sdk", models: "unknown: Claude Agent SDK model list timed out" },
    {
      runtime: "autobyteus",
      providers: [
        { provider: "Zed Provider", models: [{ id: "gpt-a", name: "Also GPT A" }] },
        { provider: "Unread Provider", models: "unknown: Unread Provider model list could not be read" },
      ],
    },
  ],
};

const rows = (exclude) => switchableModels(reading, exclude).map((model) => `${model.runtimeKind}/${model.llmModelIdentifier}/${model.providerName}/${model.name}`);

test("lists the models that can run now, by the reading's order, with a provider name (autobyteus-844)", () => {
  assert.deepEqual(rows(null), ["codex_app_server/gpt-a/Codex App Server/GPT A", "autobyteus/gpt-a/Zed Provider/Also GPT A"]);
});

test("leaves out the failed launch, on its runtime only", () => {
  assert.deepEqual(rows({ runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-a" }), ["autobyteus/gpt-a/Zed Provider/Also GPT A"]);
});

test("a node with nothing runnable lists nothing", () => {
  assert.deepEqual(switchableModels({ agentRuntimes: [] }, null), []);
});
