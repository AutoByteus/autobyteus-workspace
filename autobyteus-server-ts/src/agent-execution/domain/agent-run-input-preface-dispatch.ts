import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { combineNoticesWithInput, platformInputPrefaceMetadata, readPlatformInputPreface } from "autobyteus-ts/agent/message/platform-input-preface-metadata.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import type { AgentRunBackendInputDispatch } from "../input/agent-run-input-contract.js";
import type { AgentRun } from "./agent-run.js";
import type { AgentRunInputPreface, AgentRunPreface, AgentRunPrefaceContext } from "./agent-run-input-preface.js";

const logger = console;

/** External inputs include notice inputs. Never preface a tool continuation or prefix the same input twice. */
export const canCarryPreface = (message: AgentInputUserMessage): boolean =>
  message.senderType !== SenderType.TOOL
  && readPlatformInputPreface(message.metadata) === null;

/** The model reads every notice, then the input. Preserve the input's sender, files and metadata. */
export const combinePrefaces = (
  dispatch: AgentRunBackendInputDispatch,
  prefaces: readonly AgentRunPreface[],
): AgentRunBackendInputDispatch => {
  if (!prefaces.length) return dispatch;
  const original = dispatch.message;
  const notices = prefaces.map((preface) => ({
    content: preface.text,
    senderId: preface.presentation.senderId,
    noticeId: preface.id,
    recordAsNotice: preface.recordAsNotice,
  }));
  const message = new AgentInputUserMessage(
    combineNoticesWithInput(notices, original.content),
    original.senderType,
    original.contextFiles,
    { ...original.metadata, ...platformInputPrefaceMetadata({ notices, originalContent: original.content }) },
    original.recordingFileAttachments,
  );
  return { ...dispatch, message };
};

/**
 * One run's side of the `AgentRunInputPreface` port (DEC-010): takes the pending notices for a
 * dispatch and settles each once the dispatch outcome is known. A failing port never affects the
 * input.
 */
export class AgentRunInputPrefaceDispatch {
  constructor(private readonly input: Readonly<{
    run: AgentRun;
    port: AgentRunInputPreface | null;
  }>) {}

  async take(dispatchKind: AgentRunPrefaceContext["dispatchKind"]): Promise<readonly AgentRunPreface[]> {
    if (!this.input.port) return [];
    try {
      return await this.input.port.takePrefaces(this.input.run, { dispatchKind });
    } catch (error) {
      logger.warn(`[AgentRun] input preface could not be taken for run '${this.input.run.runId}': ${String(error)}`);
      return [];
    }
  }

  /**
   * `forwardedTurnId` is the turn the provider accepted the dispatch into (undefined: not
   * forwarded; null: forwarded before the runtime reported its turn). A forwarded notice is
   * delivered; the run publishes it after its input's row (autobyteus-688 C-3). Any other
   * outcome returns it to pending.
   */
  settle(prefaces: readonly AgentRunPreface[], forwardedTurnId: string | null | undefined): void {
    const { port, run } = this.input;
    if (!port) return;
    for (const preface of prefaces) {
      try {
        if (forwardedTurnId === undefined) port.prefaceReturned(run, preface);
        else port.prefaceDelivered(run, preface, forwardedTurnId);
      } catch (error) {
        logger.warn(`[AgentRun] input preface settlement failed for run '${run.runId}': ${String(error)}`);
      }
    }
  }
}
