import type { Billing } from "../../../../token-usage/domain/runtime-model.js";
import type { ClaudeSdkQueryKind, ClaudeSdkSelectedBinding } from "../../../domain/claude-sdk-usage.js";
import { bindClaudeSelectedModel } from "./claude-selected-model-binding.js";
import type { ClaudeSessionProcessOpened } from "./claude-session-process.js";

/** What a session knows about the Claude process it has open. */
export type ClaudeOpenProcessState = {
  session: ClaudeSessionProcessOpened["session"];
  queryKind: ClaudeSdkQueryKind;
  selectedBinding: Promise<ClaudeSdkSelectedBinding>;
  /** Set once the start message has been read. */
  startMessageRead: boolean;
  /** How this process pays its calls, from its start message. */
  billing: Billing;
  /**
   * A `resume`-opened process restarts cumulative `modelUsage` from an unknown origin, so its
   * first emitted usage observation is marked as a series restart (SR-012). The mark is
   * consumed only when an event is actually emitted (IC-5).
   */
  seriesRestartPending: boolean;
};

export const openProcessStateOf = (opened: ClaudeSessionProcessOpened, model: string): ClaudeOpenProcessState => ({
  session: opened.session,
  queryKind: opened.binding.kind,
  selectedBinding: bindClaudeSelectedModel.resolve(opened.session, model)
    .catch(() => bindClaudeSelectedModel.initial(model)),
  startMessageRead: false,
  billing: "unknown",
  seriesRestartPending: opened.binding.kind === "resume",
});
