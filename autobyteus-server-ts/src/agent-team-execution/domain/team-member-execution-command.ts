import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type { AgentRunInputOptions } from "../../agent-execution/input/agent-run-input-contract.js";

export type TeamMemberExecutionCommand =
  | Readonly<{
      kind: "post_message";
      message: AgentInputUserMessage;
      /** Passed to `AgentRun.postUserMessage` unchanged (autobyteus-285: the restart notice's observer and `onlyAsFirstInput`). */
      postOptions?: AgentRunInputOptions;
    }>
  | Readonly<{
      kind: "approve_tool";
      invocationId: string;
      approved: boolean;
      reason: string | null;
    }>
  | Readonly<{
      kind: "interrupt";
    }>
  /**
   * autobyteus-729 (REQ-002): the user's stop of this one member: its turn ends and its runtime is released with input left
   * open, so its next message starts it again (DEC-005 (a)); the Team and the other members are not touched.
   */
  | Readonly<{
      kind: "stop";
    }>
  /**
   * autobyteus-498: stops this member when it is on an outdated account of its runtime. Unlike the user's stop it holds back
   * the member's inputs until it is done; they then start it on the account in use.
   */
  | Readonly<{
      kind: "stop_for_account_change";
    }>;
