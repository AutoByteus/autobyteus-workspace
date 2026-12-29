import type { KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";

export type AgentRunBackendInputCapabilities = Readonly<{
  activeTurnAppend: "supported" | "unsupported";
}>;

export type AgentRunBackendInputDispatch =
  | Readonly<{
      kind: "start_turn";
      message: AgentInputUserMessage;
    }>
  | Readonly<{
      kind: "append_to_active_turn";
      turnId: string;
      message: AgentInputUserMessage;
    }>;

export type AgentRunBackendInputDispatchResult = Readonly<{
  forwarded: boolean;
  code?: string;
  message?: string;
  turnId: string | null;
  platformAgentRunId?: string | null;
  /**
   * Only with `forwarded: false`, and only when the backend guarantees nothing reached the
   * provider. AgentRun requeues the input at its FIFO place instead of failing it:
   * - on an `append_to_active_turn` dispatch (the turn it targeted is no longer active), it then
   *   starts the next turn (or appends into a different later turn), never the same turn again;
   * - on a `start_turn` dispatch that met a turn the agent started itself, the next claim
   *   uses the live snapshot and capability. It joins that turn if supported, otherwise
   *   waits, or starts a new turn if the agent is already idle.
   */
  undeliveredRetryAsStart?: true;
  /**
   * Only with `forwarded: true`: the user ended the turn after its start was published and before its text reached the
   * provider. The input ends with that turn, like any interrupted one; a notice combined into it stays pending for the
   * next input, and its `forwarded` fact carries this, so a sender of a notice can keep its own pending too.
   */
  interruptedBeforeDelivery?: true;
}>;

/** The running turn holds an appended message and says later whether it took it. `settled` never rejects. */
export type AgentRunBackendInputWaiting = Readonly<{
  settled: Promise<AgentRunBackendInputDispatchResult>;
}>;

export type AgentRunInputRejectionCode =
  | "AGENT_RUN_INPUT_INVALID"
  | "AGENT_RUN_NOT_ACCEPTING_INPUT"
  /** `onlyAsFirstInput` input on a run instance that already reserved or admitted input. */
  | "AGENT_RUN_INPUT_NOT_FIRST"
  /**
   * A not-yet-started configured Agent could not start for this input. Used for both the rejected
   * reservation and the not-accepted `postMessage` result; the message names the underlying cause.
   */
  | "AGENT_RUN_ACTIVATION_FAILED";

export type AgentRunInputLifecycle =
  | Readonly<{ kind: "admitted" }>
  | Readonly<{
      kind: "forwarded";
      dispatchKind: AgentRunBackendInputDispatch["kind"];
      turnId: string | null;
      /** When the node admitted the input, ISO 8601 (autobyteus-628 SR-006): its message's recorded time. */
      acceptedAt: string;
      /**
       * The user ended the turn before the input's text reached the provider; `interrupted` follows. A sender that
       * records what the agent was told, as a platform notice does, treats it as not delivered.
       */
      interruptedBeforeDelivery?: true;
    }>
  | Readonly<{ kind: "held" | "resumed"; turnId: string }>
  | Readonly<{ kind: "turn_associated"; turnId: string }>
  | Readonly<{ kind: "completed"; turnId: string | null }>
  | Readonly<{ kind: "interrupted"; turnId: string | null }>
  | Readonly<{
      kind: "failed";
      code: string;
      message: string;
      turnId: string | null;
    }>
  | Readonly<{
      kind: "cancelled";
      code: "AGENT_RUN_TERMINATED_BEFORE_INPUT_FORWARD";
    }>;

export type AgentRunInputLifecycleObserver = (fact: AgentRunInputLifecycle) => void;

export type AgentRunInputOptions = Readonly<{
  lifecycleObserver?: AgentRunInputLifecycleObserver;
  /**
   * Admit this input only as the first input of this run instance (autobyteus-285 restart resume): refused with
   * `AGENT_RUN_INPUT_NOT_FIRST` when the instance has already reserved or admitted any input. Decided in the run's
   * dispatch queue, so another input either comes first (and this one is refused) or is queued after it.
   */
  onlyAsFirstInput?: boolean;
}>;

export type CommittedAgentRunInput = Readonly<{
  release(): void;
}>;

export type AgentRunInputReservation = Readonly<{
  agentRunId: string;
  commit(): CommittedAgentRunInput;
  cancel(): void;
}>;

export type AgentRunInputReservationResult =
  | Readonly<{ reserved: false; code: AgentRunInputRejectionCode; message: string; keyProblem?: KeyProblem }>
  | Readonly<{ reserved: true; reservation: AgentRunInputReservation }>;
