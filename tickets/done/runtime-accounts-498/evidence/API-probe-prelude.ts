// Shared header of the temporary probes API-05a and API-10* since IR-011: a real HTTP node, stand-in programs, synthetic accounts.
// The run scripts copy it to a file directly in autobyteus-server-ts/, append their case, and remove the file afterwards.
import "reflect-metadata";
import WebSocket from "ws";
import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { agentStreamFramesOf, waitConnected, type AgentStreamFrame } from "./tests/e2e/helpers/agent-stream-frames.js";
import { sendE2eSendMessageCommand } from "./tests/e2e/helpers/websocket-command-helpers.js";
import { fakeRuntimeState } from "./tests/e2e/helpers/agent-runtimes-e2e-harness.js";
import { until } from "./tests/e2e/helpers/agy-runtime-error-fixture.js";
import { startRuntimeAccountsNode, type RuntimeAccountsNode } from "./tests/e2e/helpers/runtime-accounts-e2e-node.js";
const fake = await vi.hoisted(async () => {
  const { prepareFakeRuntimes } = await import("./tests/e2e/helpers/agent-runtimes-e2e-harness.js");
  const runtime = prepareFakeRuntimes({ label: "probe-498", grokInstalled: true });
  vi.stubEnv("DISPLAY", ":42");
  vi.stubEnv("HOME", runtime.root);
  vi.stubEnv("CODEX_HOME", runtime.root + "/codex");
  vi.stubEnv("DEEPSEEK_HARNESS_COMMAND", runtime.root + "/missing/dsh");
  vi.stubEnv("PATH", runtime.binDir + ":" + process.env.PATH);
  return runtime;
});
const states = fakeRuntimeState(fake.stateDir);
let node: RuntimeAccountsNode;
/** Set by a probe before the node starts. */
const beforeNode: Array<() => Promise<void> | void> = [];
const kinds: string[] = [];
beforeAll(async () => {
  for (const cli of ["codex", "claude", "grok", "agy"]) states.set(cli + "-account", "signedIn");
  states.set("codex-track-accounts", "yes");
  for (const step of beforeNode) await step();
  node = await startRuntimeAccountsNode(fake, kinds);
}, 120_000);
afterAll(async () => {
  try { await node?.close(); } finally { vi.unstubAllEnvs(); await fake.dispose(); }
}, 60_000);
/** One agent run and its stream, as the page opens it. */
const openRun = async (runId: string) => {
  const socket = new WebSocket(node.socketUrl("/ws/agent/" + runId));
  const frames: AgentStreamFrame[] = [];
  socket.on("message", (data) => frames.push(...agentStreamFramesOf(JSON.parse(String(data)))));
  await waitConnected(frames);
  return { socket, frames, send: (content: string) => sendE2eSendMessageCommand(socket, { agent_run_id: runId, content }) };
};
