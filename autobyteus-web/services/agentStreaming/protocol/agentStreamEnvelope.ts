import { agentInputStateSchema, type AgentInputStateDto } from '@autobyteus/agent-presentation-contracts';
import type { SegmentContentPayload, ServerMessage } from './messageTypes';
import { parseServerMessage, validateCanonicalBoundary } from './messageParser';

/** A frame of an agent run's own stream carries its number in the run's sequence (autobyteus-461 SR-087). */
export type NumberedFrame = Readonly<{ sequence: number; sequence_through?: number }>;

/**
 * The run's snapshot (autobyteus-688 C-1): `frames`, the history frames of its stored window, then its unconfirmed
 * turns' frames (numbered), in the order to fold; `earlier`, where stored history before the window ends (null: none);
 * the base and the sequence it names (null: a stopped run, whose frames are all history).
 */
export interface AgentStreamSnapshotPayload {
  frames: Array<ServerMessage & Partial<NumberedFrame>>;
  earlier: string | null;
  /** The run's current input state, or null when the node cannot tell it (a stopped run, a peer's relay; autobyteus-540 D-8). */
  input_state: AgentInputStateDto | null;
  base_sequence: number;
  live_sequence_id: string | null;
}

/** What `/ws/agent` sends: the run's messages (numbered when they are frames of its stream), its snapshot, content batches. */
export type AgentStreamWireMessage =
  | (ServerMessage & Partial<NumberedFrame>)
  | { type: 'AGENT_STREAM_SNAPSHOT'; payload: AgentStreamSnapshotPayload }
  | ({ type: 'SEGMENT_CONTENT_BATCH'; payload: { items: SegmentContentPayload[] } } & NumberedFrame);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const isSequence = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

/** Parses one `/ws/agent` message; every frame (a snapshot's frames too) passes the strict message parser. */
export const parseAgentStreamMessage = (raw: string): AgentStreamWireMessage => {
  const data = JSON.parse(raw) as unknown;
  if (!isRecord(data) || typeof data.type !== 'string') return parseServerMessage(raw);
  if (data.type === 'AGENT_STREAM_SNAPSHOT') {
    const payload = data.payload;
    if (!isRecord(payload) || !Array.isArray(payload.frames) || !(payload.earlier === null || typeof payload.earlier === 'string')
      || !isSequence(payload.base_sequence) || !(payload.live_sequence_id === null || typeof payload.live_sequence_id === 'string')) {
      throw new Error('Invalid AGENT_STREAM_SNAPSHOT payload');
    }
    if (payload.input_state !== null) agentInputStateSchema.parse(payload.input_state);
    const frames = payload.frames.map((frame) => {
      if (!isRecord(frame) || (hasOwnSequence(frame) && !isSequence(frame.sequence))) throw new Error('Invalid snapshot frame');
      return { ...parseServerMessage(JSON.stringify(frame)), ...(hasOwnSequence(frame) ? { sequence: frame.sequence } : {}) };
    });
    return { type: 'AGENT_STREAM_SNAPSHOT', payload: { ...payload, frames } } as unknown as AgentStreamWireMessage;
  }
  if (data.type === 'SEGMENT_CONTENT_BATCH') {
    const payload = data.payload;
    if (!isRecord(payload) || !Array.isArray(payload.items) || !isSequence(data.sequence)
      || !isSequence(data.sequence_through) || data.sequence_through < data.sequence) {
      throw new Error('Invalid SEGMENT_CONTENT_BATCH');
    }
    for (const item of payload.items) validateCanonicalBoundary('SEGMENT_CONTENT', item);
    return data as unknown as AgentStreamWireMessage;
  }
  const message = parseServerMessage(raw) as AgentStreamWireMessage;
  if (hasOwnSequence(data) && !isSequence(data.sequence)) throw new Error('Invalid frame sequence');
  return message;
};

const hasOwnSequence = (data: Record<string, unknown>): boolean => Object.prototype.hasOwnProperty.call(data, 'sequence');
