import { AgentStreamWebSocketEgress } from "./agent-stream-websocket-egress.js";
import { createSequencedStreamEgressControlComposition } from "./agent-stream-egress-control-composition.js";
import { agentStreamSequencedShape } from "./agent-stream-sequenced-shape.js";

/**
 * An agent run stream's egress over its WebSocket: its frames are numbered (SR-087), coalesced content keeps the range
 * it covers, and nothing is suppressed. Shared by the agent stream's sessions: a person's run and an application's run.
 */
export const createAgentRunStreamEgress = (
  connection: Readonly<{ send(data: string): void }>,
  onSendError: (error: unknown) => void,
): AgentStreamWebSocketEgress => new AgentStreamWebSocketEgress({
  sendRaw: (payload) => connection.send(payload),
  serialize: (message) => JSON.stringify(message),
  createControls: (options) => createSequencedStreamEgressControlComposition(agentStreamSequencedShape, options),
  onSendError,
});
