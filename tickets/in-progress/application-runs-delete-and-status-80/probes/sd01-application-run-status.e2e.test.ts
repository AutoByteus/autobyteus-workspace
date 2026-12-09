/**
 * SD-01 (autobyteus-80, Solution Designer probe): what the node tells the run view about an application's run while it
 * works, on a real built node with Lead Radar imported (Lead Radar's own real-node harness: scripted model, Tavily
 * stand-in).
 *
 * Copy into a Lead Radar worktree's tests/e2e/ and run there:
 *   RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=<built autobyteus-server-ts> \
 *     npx vitest run tests/e2e/sd01-application-run-status.e2e.test.ts --no-watch
 *
 * Expected on the base (the defect): while the binding is ATTACHED and the model holds its reply (the run is working),
 * getAgentRunResumeConfig(runId).isActive is false and the agent stream's first AGENT_STATUS is "offline".
 * Also prints what deleting the run as the user does (deleteStoredRun) answers today.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  PROFILE, bindingOf, callTool, closing, e2eEnabled, gate, heldBy, playSteps, startEnvironment, waitFor, type Environment,
} from "./support/harness.js";
import { answerFromCorpus } from "./support/tavily-stub.js";

const key = `tvly-${["dev", "e2e"].join("-")}-${"0".repeat(24)}`;
let environment: Environment;

/** Opens the run's stream as the run view does; collects every message type until `stop()` resolves. */
const openStream = async (runId: string) => {
  const url = `${environment.node.baseUrl.replace(/^http/, "ws")}/ws/agent/${encodeURIComponent(runId)}`;
  const { default: WebSocket } = await import(process.env.SD_WS_MODULE ?? "ws");
  const received: Array<{ type: string; status?: string; at: number }> = [];
  const socket = new WebSocket(url, { headers: { authorization: `Bearer ${environment.node.credential}` } });
  socket.on("message", (data: Buffer) => {
    const message = JSON.parse(String(data)) as { type: string; payload: { status?: string } };
    received.push({ type: message.type, status: message.payload?.status, at: Date.now() });
  });
  await new Promise((resolve, reject) => { socket.once("open", resolve); socket.once("error", reject); });
  return { received, close: () => socket.close() };
};

describe.runIf(e2eEnabled)("SD-01: an application's working run, as the node reports it", () => {
  beforeAll(async () => {
    environment = await startEnvironment();
    await environment.configure([{ key: "tavilyApiKey", action: "SET_SECRET", secret: key }]);
    environment.tavily.setBehavior(answerFromCorpus);
  }, 180_000);
  afterAll(async () => { await environment?.cleanup(); });

  it("reports the working run as inactive / offline", async () => {
    const held = gate();
    environment.model.setScript(playSteps([() => callTool("submit_profile", PROFILE), heldBy(held, closing)]));
    const { searchId } = await environment.command("startSearch", { target: "https://cal.com" });
    const binding = await waitFor("the run to be bound", () => {
      const row = bindingOf(environment, searchId);
      return row?.agent_run_id ? row : null;
    });
    await waitFor("the model to hold", () => environment.model.requests.length >= 2, 60_000);
    const runId = String(binding.agent_run_id);

    const resume = await environment.node.graphql(
      `query($runId: String!) { getAgentRunResumeConfig(runId: $runId) { isActive application { name } } }`, { runId });
    const stream = await openStream(runId);
    await new Promise((resolve) => setTimeout(resolve, 2_000));
    const beforeRelease = stream.received.length;
    const releasedAt = Date.now();
    held.release();
    await waitFor("the search to end", async () => (await environment.detail(searchId)).status !== "running", 60_000);
    await new Promise((resolve) => setTimeout(resolve, 3_000));
    stream.close();
    const afterRelease = stream.received.filter((message) => message.at >= releasedAt);
    const status = stream.received.find((message) => message.type === "AGENT_STATUS")?.status;
    const del = await environment.node.graphql(
      `mutation($runId: String!) { deleteStoredRun(runId: $runId) { success message } }`, { runId });
    console.log("SD-01", JSON.stringify({ searchId, runId, bindingStatus: binding.status, resume: resume.data ?? resume.errors,
      firstStreamStatus: status, typesBeforeRelease: stream.received.slice(0, beforeRelease).map((m) => m.type),
      messagesAfterRelease: afterRelease.map((m) => `${m.type}${m.status ? `:${m.status}` : ""}`),
      searchStatus: (await environment.detail(searchId)).status, bindingAfter: bindingOf(environment, searchId),
      userDelete: del.data ?? del.errors }));
    expect(binding.status).toBe("ATTACHED");
  }, 240_000);
});
