import { describe, expect, it } from 'vitest';
import { TurnInputIntake } from '../../../src/agent/turn-input-intake.js';
import { UserMessageReceivedEvent } from '../../../src/agent/events/agent-events.js';
import { AgentInputUserMessage } from '../../../src/agent/message/agent-input-user-message.js';

const eventOf = (content: string) => new UserMessageReceivedEvent(new AgentInputUserMessage(content));
const contentsOf = (events: readonly UserMessageReceivedEvent[]) =>
  events.map((event) => event.agentInputUserMessage.content);

describe('TurnInputIntake', () => {
  it('keeps offers pending in arrival order; peek does not take them', () => {
    const intake = new TurnInputIntake('turn_1', () => true);
    void intake.offer(eventOf('first'));
    void intake.offer(eventOf('second'));
    expect(contentsOf(intake.peek())).toEqual(['first', 'second']);
    expect(contentsOf(intake.peek())).toEqual(['first', 'second']);
    expect(contentsOf(intake.take().map(({ event }) => event))).toEqual(['first', 'second']);
    expect(intake.peek()).toEqual([]);
    expect(intake.take()).toEqual([]);
  });

  it('settles a claimed offer as taken when its trace was recorded, else refused', async () => {
    const recorded = new Set<UserMessageReceivedEvent>();
    const intake = new TurnInputIntake('turn_1', (event) => recorded.has(event));
    const kept = eventOf('kept');
    const keptResult = intake.offer(kept);
    const lostResult = intake.offer(eventOf('lost'));
    const [first, second] = intake.take();
    recorded.add(kept);
    intake.settleClaimed(first!);
    intake.settleClaimed(second!);
    await expect(keptResult).resolves.toEqual({ kind: 'taken', turnId: 'turn_1' });
    await expect(lostResult).resolves.toEqual({ kind: 'refused', reason: 'turn_ended' });
  });

  it('close refuses pending and later offers but leaves claimed ones to their settlement', async () => {
    const intake = new TurnInputIntake('turn_1', () => true);
    const claimedResult = intake.offer(eventOf('claimed'));
    const [claimed] = intake.take();
    const pendingResult = intake.offer(eventOf('pending'));
    intake.close('runtime_stopped');
    intake.close('turn_ended');
    await expect(pendingResult).resolves.toEqual({ kind: 'refused', reason: 'runtime_stopped' });
    await expect(intake.offer(eventOf('late'))).resolves.toEqual({ kind: 'refused', reason: 'runtime_stopped' });
    expect(intake.peek()).toEqual([]);

    intake.settleClaimed(claimed!);
    intake.settleClaimed(claimed!);
    await expect(claimedResult).resolves.toEqual({ kind: 'taken', turnId: 'turn_1' });
  });
});
