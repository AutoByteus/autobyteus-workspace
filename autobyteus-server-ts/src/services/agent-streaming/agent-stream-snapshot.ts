import type { AgentInputStateDto } from "@autobyteus/agent-presentation-contracts";
import { turnIdOfReplayTurnGroup } from "../../run-history/projection/historical-replay-event-identity.js";
import type { HistoryRead } from "../../run-history/projection/history-window.js";
import type { AgentStreamBase, AgentStreamSequence } from "./agent-stream-sequence.js";
import { historyFrames } from "./history-frames.js";
import { ServerMessage, ServerMessageType } from "./models.js";

/**
 * A run's stored window as replay events (autobyteus-688 C-1, C-5: its newest whole turns), with the cursor of the
 * history before it, as its history service reads it.
 */
export type ReadHistoryWindow = (runId: string) => Promise<HistoryRead>;

/** The active run's current input state (its queued, forwarded and held input), as `AgentRun.getInputStateSnapshot` gives it. */
export type ReadInputState = () => AgentInputStateDto;

/**
 * An agent run's own stream snapshot (autobyteus-688 C-1): `frames`, the history frames of its stored window's turns,
 * then the frames of its turns not confirmed at the base, in the order to fold; `earlier`, the cursor of the whole turns
 * before the window (`agentRunHistoryPage`, C-4; null: none). Frames after the base follow on the stream. `input_state` is the run's current input
 * state, so a reconnecting page sees a message the run holds until its turn ends (autobyteus-540 D-8); `null` when this
 * node cannot tell it (a stopped run, a peer's relay).
 */
export type AgentStreamSnapshotPayload = Readonly<{
  frames: readonly Record<string, unknown>[];
  earlier: string | null;
  input_state: AgentInputStateDto | null;
  base_sequence: number;
  live_sequence_id: string | null;
}>;

const storedFrames = (runId: string, window: HistoryRead, keep: (turnId: string | null) => boolean) =>
  historyFrames(runId, window.replay.filter((item) => item.kind === "system_instruction" || keep(turnIdOfReplayTurnGroup(item.turnGroupId))))
    .map((frame) => frame.toJSON());

/**
 * An active run: the stored window, read after the base, keeps the turns that predate the sequence or were confirmed at
 * the base (and every row with no turn); the unconfirmed turns come from their frames. Each turn so comes from one
 * source (autobyteus-461 SR-087).
 */
export const activeRunSnapshot = async (
  sequence: AgentStreamSequence,
  base: AgentStreamBase,
  readWindow: ReadHistoryWindow,
  readInputState: ReadInputState | null,
): Promise<AgentStreamSnapshotPayload> => {
  const window = await readWindow(sequence.runId);
  const stored = storedFrames(sequence.runId, window, sequence.keepsStored(base));
  return Object.freeze({
    frames: [...stored, ...base.turnFrames.map((frame) => frame.message.toJSON())],
    earlier: window.earlier,
    // Read after the stored part: an entry stays in the input state until its turn's end (pendingSnapshot), so a
    // queued message is in one of the two whenever this runs.
    input_state: readInputState ? readInputState() : null,
    base_sequence: base.baseSequence,
    live_sequence_id: base.liveSequenceId,
  });
};

/** A stopped run, or a run with no active sequence: its stored window's history frames. */
export const storedRunSnapshot = async (runId: string, readWindow: ReadHistoryWindow): Promise<AgentStreamSnapshotPayload> => {
  const window = await readWindow(runId);
  return Object.freeze({ frames: storedFrames(runId, window, () => true), earlier: window.earlier, input_state: null,
    base_sequence: 0, live_sequence_id: null });
};

export const agentStreamSnapshotMessage = (payload: AgentStreamSnapshotPayload): ServerMessage =>
  new ServerMessage(ServerMessageType.AGENT_STREAM_SNAPSHOT, payload as unknown as Record<string, unknown>);
