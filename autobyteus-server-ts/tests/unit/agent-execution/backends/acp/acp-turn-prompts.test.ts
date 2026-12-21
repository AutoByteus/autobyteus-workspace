import { describe, expect, it } from "vitest";
import { AcpTurnPrompts } from "../../../../../src/agent-execution/backends/acp/session/acp-turn-prompts.js";

const notice = { content: "wake", senderId: "agent" };
const own = { promptId: "own", notice: null };
const next = { promptId: "next", notice: null };
const client = { promptId: "client", notice: null };

describe("AcpTurnPrompts (AC-022)", () => {
  it("does not end with a message answered before the agent's prompt ends", () => {
    const turn = new AcpTurnPrompts(own);
    const { request } = turn.messageSent({ compactCommand: false });
    turn.messageAnswered(request);
    turn.promptEnded("unrelated");
    expect(turn.isOver).toBe(false);
    turn.promptEnded("own");
    expect(turn.isOver).toBe(true);
  });

  it("ends an input turn with the agent's prompt when the message was refused during that prompt", () => {
    const turn = new AcpTurnPrompts();
    const { request } = turn.messageSent({ compactCommand: false });
    expect(turn.promptRuns(own, true)).toBe(true);
    turn.messageAnswered(request);
    expect(turn.isOver).toBe(false);
    turn.promptEnded("own");
    expect(turn.isOver).toBe(true);
  });

  it("forgets an unrun refusal, not the other message's pending answer", () => {
    const turn = new AcpTurnPrompts(own);
    const first = turn.messageSent({ compactCommand: false });
    const refused = turn.messageSent({ compactCommand: false });
    turn.promptEnded("own");
    turn.promptRuns(client, false);
    turn.messageAnswered(refused.request);
    turn.promptEnded("client");
    expect(turn.isOver).toBe(false);
    expect(turn.promptRuns(next, true)).toBe(false);
    turn.messageAnswered(first.request);
    expect(turn.isOver).toBe(true);
    expect(turn.next).toEqual(next);
  });

  it("does not lose the second queued message when the first is answered", () => {
    const turn = new AcpTurnPrompts(own);
    const first = turn.messageSent({ compactCommand: false });
    const second = turn.messageSent({ compactCommand: false });
    turn.promptEnded("own");
    expect(turn.promptRuns(client, false)).toBe(true);
    expect(turn.promptRuns(client, false)).toBe(false);
    turn.promptEnded("client");
    turn.messageAnswered(first.request);
    expect(turn.promptRuns(next, true)).toBe(true);
    expect(turn.next).toBeNull();
    turn.promptEnded("next");
    expect(turn.isOver).toBe(false);
    turn.messageAnswered(second.request);
    expect(turn.isOver).toBe(true);
  });

  const handOver = () => {
    const turn = new AcpTurnPrompts(own);
    const first = turn.messageSent({ compactCommand: false });
    turn.promptEnded("own");
    turn.promptRuns(client, false);
    turn.promptEnded("client");
    expect(turn.promptRuns(next, true)).toBe(false);
    return { turn, first };
  };

  it.each([true, false])("delivers a note once, before the hand-over: %s", (early) => {
    const { turn, first } = handOver();
    if (early) expect(turn.takeNotice("next", notice)).toBe(false);
    expect(turn.promptRuns(next, true)).toBe(false);
    turn.messageAnswered(first.request);
    expect(turn.isOver).toBe(true);
    expect(turn.next?.notice).toEqual(early ? notice : null);
    const following = new AcpTurnPrompts(turn.next!);
    expect(following.takeNotice("next", notice)).toBe(!early);
    expect(following.takeNotice("next", notice)).toBe(false);
  });

  it("moves an announced prompt and its note into this turn if another message joins", () => {
    const { turn, first } = handOver();
    turn.takeNotice("next", notice);
    const joined = turn.messageSent({ compactCommand: false });
    expect(joined.notice).toEqual(notice);
    expect(turn.takeNotice("next", notice)).toBe(false);
    expect(turn.next).toBeNull();
    turn.messageAnswered(first.request);
    turn.messageAnswered(joined.request);
    expect(turn.isOver).toBe(false);
    turn.promptEnded("next");
    expect(turn.isOver).toBe(true);
  });

  it("ends on the response for an agent without prompt signals", () => {
    const turn = new AcpTurnPrompts();
    const { request } = turn.messageSent({ compactCommand: false });
    expect(turn.isOver).toBe(false);
    turn.messageAnswered(request);
    expect(turn.isOver).toBe(true);
  });
});
