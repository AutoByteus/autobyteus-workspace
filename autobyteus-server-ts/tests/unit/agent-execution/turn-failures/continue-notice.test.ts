import { describe, expect, it } from "vitest";
import { readPresentAsNotice } from "autobyteus-ts/agent/message/present-as-notice-metadata.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { CONTINUE_TEXT } from "../../../../src/agent-execution/domain/continue-notice-text.js";
import { FAILED_TURN_CONTINUE_SENDER_ID } from "../../../../src/agent-execution/domain/system-task-notification-senders.js";
import { buildContinueNotice } from "../../../../src/agent-execution/turn-failures/continue-notice.js";

// autobyteus-83 DS-007: the one continue notice every continue sender posts.

describe("the continue notice", () => {
  it("is one SYSTEM input of the one sentence, shown as a notice from its own sender, with a new id each time", () => {
    const first = buildContinueNotice();
    const second = buildContinueNotice();
    expect(CONTINUE_TEXT).toBe("Continue the task where it was left off.");
    expect(first.notice.content).toBe(CONTINUE_TEXT);
    expect(first.notice.senderType).toBe(SenderType.SYSTEM);
    expect(first.notice.metadata).toMatchObject({ sender_id: FAILED_TURN_CONTINUE_SENDER_ID, message_id: expect.any(String) });
    expect(readPresentAsNotice(first.notice.metadata)).toEqual({ senderId: FAILED_TURN_CONTINUE_SENDER_ID, details: null });
    expect(first.notice.metadata.message_id).not.toBe(second.notice.metadata.message_id);
    // The post adds nothing: the run shows the notice in the turn it enters.
    expect(first.postOptions).toEqual({});
  });
});
