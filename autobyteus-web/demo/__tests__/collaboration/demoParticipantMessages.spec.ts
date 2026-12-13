// The demo's Messages (autobyteus-738 D-3, AC-005): a participant's messages answer the current contract
// (`collaborationParticipantMessagesDtoSchema`, autobyteus-565), as the client's `participantMessagesQuery` parses it: newest
// first, `counterparts` (none: every agent of a demo message is in its root's tree), `hasMore`, and a page after `before`.
import { collaborationParticipantMessagesDtoSchema } from '@autobyteus/collaboration-stream-contracts';
import { describe, expect, it } from 'vitest';
import { demoGraphqlHandlers } from '../../graphql';
import { participantMessageOf } from '../../world/participantMessages';
import { createDemoWorld, type DemoAgent, type DemoRun } from '../../world/DemoWorld';

const ROOT_KIND = { agent: 'agent', team: 'agent_team', org: 'agent_org' } as const;

const messagesOf = async (world: ReturnType<typeof createDemoWorld>, root: DemoRun, agent: DemoAgent, before: { createdAt: string; messageId: string } | null = null) =>
  collaborationParticipantMessagesDtoSchema.parse((await demoGraphqlHandlers.CollaborationParticipantMessages(
    { rootKind: ROOT_KIND[root.kind], rootRunId: root.runId, agentRunId: agent.agentRunId, before }, world,
  )).collaborationParticipantMessages);

/** A standalone run's participant (a hub's own agent, it has a delegated run to talk to), a Team member and an Org member. */
const participantsOf = (world: ReturnType<typeof createDemoWorld>): Array<[string, DemoRun, DemoAgent]> => {
  const hub = world.allRuns().find((run) => run.kind === 'agent' && run.delegator === null && run.coordinator.delegated.length > 0)!;
  const team = world.allRuns().find((run) => run.kind === 'team')!;
  const org = world.allRuns().find((run) => run.kind === 'org')!;
  return [['a standalone run', hub, hub.coordinator.delegated[0]!.coordinator], ['a Team', team, team.agents[1]!], ['an Org', org, org.agents[0]!]];
};

describe('the demo Messages answer', () => {
  it.each([0, 1, 2])('participant %#: parsed by the contract, newest first, no counterparts, no more', async (index) => {
    const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'));
    const [, root, agent] = participantsOf(world)[index]!;
    const page = await messagesOf(world, root, agent);
    expect(page.messages.length).toBeGreaterThan(1);
    expect(page.counterparts).toEqual([]);
    expect(page.hasMore).toBe(false);
    const times = page.messages.map((message) => message.createdAt);
    expect(times).toEqual([...times].sort().reverse());
    for (const message of page.messages) {
      expect([message.senderAgentRunId, message.receiverAgentRunId]).toContain(agent.agentRunId);
    }
  });

  it('a `before` at the newest message returns only the older ones', async () => {
    const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'));
    for (const [, root, agent] of participantsOf(world)) {
      const first = await messagesOf(world, root, agent);
      const newest = first.messages[0]!;
      const next = await messagesOf(world, root, agent, { createdAt: newest.createdAt, messageId: newest.messageId });
      expect(next).toEqual({ messages: first.messages.slice(1), counterparts: [], hasMore: false });
      const last = first.messages.at(-1)!;
      expect((await messagesOf(world, root, agent, { createdAt: last.createdAt, messageId: last.messageId })).messages).toEqual([]);
    }
  });

  it('an unknown root or participant is an error, as now', () => {
    const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'));
    const [, team, member] = participantsOf(world)[1]!;
    expect(() => demoGraphqlHandlers.CollaborationParticipantMessages({ rootKind: 'agent_team', rootRunId: 'no-such-run', agentRunId: member.agentRunId }, world))
      .toThrow(/was not found/);
    expect(() => demoGraphqlHandlers.CollaborationParticipantMessages({ rootKind: 'agent_team', rootRunId: team.runId, agentRunId: 'no-such-agent' }, world))
      .toThrow(/is not a participant/);
  });

  it('a message reference still finds its message among every participant', async () => {
    const world = createDemoWorld(new Date('2026-11-19T12:00:00Z'));
    for (const [, root, agent] of participantsOf(world)) {
      const message = (await messagesOf(world, root, agent)).messages.at(-1)!;
      expect(participantMessageOf(world, ROOT_KIND[root.kind], root.runId, message.messageId)).toEqual(message);
    }
  });
});
