import { randomUUID } from "node:crypto";
import WebSocket from "ws";
import { getStudioAgentRunService } from "../../../src/api/graphql/studio-application-api-services.js";

/**
 * Restoring a stopped agent run in a test (autobyteus-546 REQ-009). There is no GraphQL restore: the `restoreAgentRun`
 * mutation was test-only and is gone. The product restores a stopped run when the user sends it a message on its own
 * stream (`/ws/agent/<id>`): the command coordinator activates it through `AgentRunService`, then posts the message.
 *
 * - A suite whose server runs in its own process restores without input through that service: `restoreStoppedAgentRun`.
 * - A suite whose server is a separate process (a built `dist/app.js`) has no service handle; it restores the run the way
 *   the app does, with the user's message: `restoreAgentRunByMessage`.
 */

/** The outcome a test asserts of a restore: success and the run's ID, or the refusal's text. */
export type AgentRunRestore = Readonly<{ success: boolean; message: string; runId: string | null }>;

/** In-process suites: restores a stopped agent run without input (`AgentRunService.restoreAgentRun`); a refusal is its error. */
export const restoreStoppedAgentRun = async (runId: string): Promise<AgentRunRestore> => {
  try {
    const restored = await getStudioAgentRunService().restoreAgentRun(runId);
    return { success: true, message: "Agent run restored.", runId: restored.run.runId };
  } catch (error) {
    return { success: false, message: String(error), runId: null };
  }
};

type Frame = { type?: string; payload?: Record<string, any> };
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * A separate server process: restores a stopped agent run as the app does, by the user's message on the run's own stream.
 * Resolves with the message's acknowledgement: accepted once the run is active and the message posted; rejected with the
 * refusal's code and text when the run cannot start (`ACTIVATION_FAILED`). Unlike a restore without input, the message
 * starts a turn.
 */
export const restoreAgentRunByMessage = async (input: Readonly<{
  url: string;
  runId: string;
  content?: string;
  timeoutMs?: number;
}>): Promise<Readonly<{ accepted: boolean; code: string | null; message: string | null }>> => {
  const socket = new WebSocket(`${input.url.replace(/^http/, "ws")}/ws/agent/${input.runId}`);
  const frames: Frame[] = [];
  socket.on("message", (raw) => { try { frames.push(JSON.parse(String(raw)) as Frame); } catch { /* not a frame */ } });
  const deadline = Date.now() + (input.timeoutMs ?? 60_000);
  const awaitFrame = async <T>(pick: () => T | undefined, missing: string): Promise<T> => {
    for (;;) {
      const found = pick();
      if (found !== undefined) return found;
      if (Date.now() > deadline) throw new Error(`agent run ${input.runId}: ${missing}; frames: ${JSON.stringify(frames.map((frame) => frame.type))}`);
      await sleep(50);
    }
  };
  try {
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    await awaitFrame(() => frames.find((frame) => frame.type === "CONNECTED"), "no CONNECTED");
    const messageId = `e2e-${randomUUID()}`;
    socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { agent_run_id: input.runId, message_id: messageId,
      dedupe_key: `agent_run_input:e2e:${messageId}`, content: input.content ?? "Continue.", context_file_paths: [], image_urls: [] } }));
    const ack = await awaitFrame(() => frames.find((frame) => frame.type === "AGENT_COMMAND_ACK" && frame.payload?.message_id === messageId)?.payload,
      "no acknowledgement of the message");
    return { accepted: ack.accepted === true, code: typeof ack.code === "string" ? ack.code : null, message: typeof ack.message === "string" ? ack.message : null };
  } finally {
    socket.close();
  }
};
