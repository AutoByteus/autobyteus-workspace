/**
 * `/ws/agent/:runId` (autobyteus-279), as the node serves it (`autobyteus-server-ts/src/services/agent-streaming`):
 * `CONNECTED`, the agent's `AGENT_STATUS`, then its `AGENT_STREAM_SNAPSHOT` (its stored history as frames; for a live run its
 * input state and the base of its own numbered sequence). Then each frame the demo's runtime publishes for the agent;
 * when the run starts or stops, a snapshot in its new mode first.
 * `SEND_MESSAGE`, `CONTINUE_TURN` and `INTERRUPT_GENERATION` go to the runtime, and their answers to this socket only.
 * A Team's or Org's member streamed with its root (autobyteus-688 C-6, autobyteus-738 D-4) answers the same, but refuses
 * every command: a member's commands go on its root's stream, as on the node.
 */
import type { DemoStreamSession } from '../demoTransport';
import { statusPayload } from '../runtime';
import { conversationOf } from '../world/conversations';
import { demoHistoryFrames } from '../world/historyFrames';
import type { DemoAgent } from '../world/DemoWorld';
import type { DemoStreamContext } from './index';

type ClientMessage = { type?: string; payload?: Record<string, unknown> };

/** A stream's `ERROR` message, as the node builds it (`services/agent-streaming/models.ts` `createErrorMessage`). */
export const demoStreamError = (code: string, message: string) => ({
  type: 'ERROR',
  payload: { code, message, error_scope: null, error_effect: null, turn_id: null, occurred_at: new Date().toISOString() },
});

export type DemoAgentStreamOptions = {
  /** The agent is a Team's or Org's member streamed with its root: its commands are refused. */
  member: boolean;
};

/** A Continue's picked model (`switch_to`, autobyteus-83): the runtime and model it names, or null for a plain Continue. */
const switchToOf = (value: unknown): { runtimeKind: string; llmModelIdentifier: string } | null => {
  const wire = value as { runtime_kind?: unknown; llm_model_identifier?: unknown } | null | undefined;
  return typeof wire?.runtime_kind === 'string' && typeof wire.llm_model_identifier === 'string'
    ? { runtimeKind: wire.runtime_kind, llmModelIdentifier: wire.llm_model_identifier } : null;
};

export const openAgentStream = (context: DemoStreamContext, agent: DemoAgent, options: DemoAgentStreamOptions = { member: false }): DemoStreamSession => {
  const { world } = context;
  const runtime = world.runtime;
  const send = (message: unknown) => context.send(JSON.stringify(message));
  const sessionId = `demo-session-${agent.agentRunId}-${Math.random().toString(36).slice(2, 10)}`;

  /** The agent's snapshot: its stored history as frames (C-1); for a live run its input state and the base of its own sequence. */
  const snapshot = () => {
    const live = agent.status !== 'offline';
    const stream = runtime.streamOf(agent);
    send({
      type: 'AGENT_STREAM_SNAPSHOT',
      payload: {
        // The demo keeps no frames of its running turn: a snapshot taken mid-turn shows what it has stored so far.
        frames: demoHistoryFrames(agent.agentRunId, conversationOf(world, agent)),
        earlier: null,
        // A stopped run's snapshot has no sequence and no input state.
        input_state: live ? runtime.inputState(agent) : null,
        base_sequence: stream.sequence,
        live_sequence_id: live ? stream.liveSequenceId : null,
      },
    });
  };

  const unsubscribe = world.onChange((change) => {
    if (change.type === 'agent_frame' && change.agent === agent) {
      send({ type: change.frame.type, payload: change.frame.payload, sequence: change.frame.sequence });
    } else if (change.type === 'run_lifecycle' && change.run === agent.run) {
      // The run started or stopped: the session switches mode (live: the node's `connectToActiveRun`; stopped: stored).
      snapshot();
    }
  });

  return {
    opened: () => {
      send({ type: 'CONNECTED', payload: { agent_id: agent.agentRunId, session_id: sessionId } });
      send({ type: 'AGENT_STATUS', payload: statusPayload(world, agent) });
      snapshot();
    },
    received: (data) => {
      const message = JSON.parse(String(data)) as ClientMessage;
      const payload = message.payload ?? {};
      if (options.member) {
        send(demoStreamError('COMMAND_NOT_ON_MEMBER_STREAM', `Agent run '${agent.agentRunId}' is a member: send its commands on its root's stream.`));
      } else if (message.type === 'SEND_MESSAGE') {
        send({ type: 'AGENT_COMMAND_ACK', payload: runtime.send(agent, payload) });
      } else if (message.type === 'CONTINUE_TURN') {
        // The user's Continue (autobyteus-83): the answer goes to this socket only, as the node's does.
        send({ type: 'CONTINUE_TURN_RESULT', payload: {
          agent_run_id: agent.agentRunId, turn_id: String(payload.turn_id ?? ''), outcome: runtime.continueFailed(agent, switchToOf(payload.switch_to)), reason: null,
        } });
      } else if (message.type === 'INTERRUPT_GENERATION') {
        send({ type: 'AGENT_COMMAND_ACK', payload: {
          command_type: 'INTERRUPT_GENERATION', command_id: String(payload.command_id ?? ''), state: 'accepted',
          target: { target_kind: 'standalone_run', run_id: agent.agentRunId },
        } });
        runtime.stop(agent);
      } else {
        console.error(`[demo] the agent stream has no answer for ${message.type}`);
      }
    },
    closed: unsubscribe,
  };
};
