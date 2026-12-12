/**
 * Each agent's stored conversation in the demo (autobyteus-279): built once from the content when first read, then kept
 * by the world, so a send in the demo appends to it. Its stream's snapshot gives it as history frames (autobyteus-688 C-1),
 * and the view folds its Activity from their tool calls.
 */
import { demoAgentEntries, demoMemberEntries, type Entry } from './content/agentWork';
import { showcaseEntries } from './content/showcase';
import type { DemoStoredEntry } from './historyFrames';
import type { DemoAgent, DemoRun, DemoWorld } from './DemoWorld';
import { delegatedAddressOf } from './runTree';

/** The Project Task Manager's closing message in the demo (all of its delegated runs are on the demo itself). */
const PTM_SUMMARY = 'Delegated six Tasks: two to copies of the Software Engineering Team, one to the Agent Package Creator, two to the Marketing Team and the Market Researcher, and one to the Support Team. I will report when they finish.';

/** The Project Task Manager's work: one `delegate_task` per run it delegated (its run tree's rows), then its summary. */
const projectTaskManagerEntries = (at: number, agent: DemoAgent): Entry[] => {
  const s = (offset: number) => Math.floor((at + offset) / 1000);
  return [
    { kind: 'message', role: 'user', content: 'Dispatch the approved desktop app Tasks.', ts: s(0) },
    ...agent.delegated.map((run, index): Entry => ({
      kind: 'tool_call', invocationId: `demo-ptm-d${index + 1}`, toolName: 'delegate_task',
      toolArgs: { recipient_address: delegatedAddressOf(run), description: run.summary }, toolResult: `Started ${run.name}.`, ts: s(10_000 + index * 5_000),
    })),
    { kind: 'message', role: 'assistant', content: PTM_SUMMARY, ts: s(50_000) },
  ];
};

const teamOf = (agent: DemoAgent) => (agent.memberName ? { name: agent.run.name, summary: agent.run.summary } : null);
const startOf = (agent: DemoAgent, spanMs: number): number => Date.parse(agent.lastActivityAt) - spanMs;

/**
 * A delegated run's first message is its work packet: the delegated agent reads it, and the conversation shows it as a
 * "New task" notice, never as the person's message (autobyteus-677 REQ-002).
 */
const workPacketOf = (run: DemoRun, delegator: DemoAgent, ts: number): Entry => ({
  kind: 'system_task_notification', role: null, senderId: 'system.task_delegation', messageId: `demo-task-${run.key}`, ts,
  content: [`You have a new task from the agent with sender run id "${delegator.agentRunId}".`,
    'When you finish, or need something you can\'t get yourself, tell that agent using send_message_to with target_agent_run_id set to that sender run id.',
    '', 'Description:', run.summary].join('\n'),
});

/** A delegated run's coordinator opens with its packet, in place of a first message of the person's. */
const withWorkPacket = (agent: DemoAgent, entries: Entry[]): Entry[] => {
  const delegator = agent.run.delegator;
  if (!delegator || agent !== agent.run.coordinator || entries.length === 0) return entries;
  const [first, ...rest] = entries;
  const packet = workPacketOf(agent.run, delegator, typeof first!.ts === 'number' ? first!.ts : 0);
  return first!.kind === 'message' && first!.role === 'user' ? [packet, ...rest] : [packet, ...entries];
};

const initialEntries = (world: DemoWorld, agent: DemoAgent): Entry[] => {
  const entries = withWorkPacket(agent, sampleEntries(world, agent));
  // An agent whose latest turn failed (autobyteus-83): the failure is the turn's last row, as the node's history replays it.
  return agent.failure ? [...entries, { kind: 'turn_failure', content: agent.failure.message, ts: Math.floor(Date.parse(agent.lastActivityAt) / 1000) }] : entries;
};

const sampleEntries = (world: DemoWorld, agent: DemoAgent): Entry[] => {
  if (agent.run.startedInDemo) return [];
  if (agent.run === world.showcaseRun) {
    const ptm = world.topLevelRuns.find((run) => run.key === 'project-task-manager-1')!;
    return showcaseEntries(startOf(agent, 90_000), ptm.runId);
  }
  if (agent.key === 'project-task-manager-1') return projectTaskManagerEntries(startOf(agent, 60_000), agent);
  const at = startOf(agent, 5 * 60_000);
  if (agent.memberName) return demoMemberEntries({ id: agent.key, name: agent.memberName }, teamOf(agent), at);
  return demoAgentEntries({ id: agent.key, name: agent.agentName, summary: agent.run.summary }, at)
    ?? demoMemberEntries({ id: agent.key, name: agent.agentName }, null, at);
};

/** The ported content's entries as stored rows: each names its kind, or the content is wrong. */
const asConversation = (entries: Entry[]): DemoStoredEntry[] => entries.map((entry) => {
  if (typeof entry.kind !== 'string') throw new Error(`[demo] a conversation entry has no kind: ${JSON.stringify(entry).slice(0, 120)}`);
  return entry as Entry & DemoStoredEntry;
});

const conversations = new WeakMap<DemoAgent, DemoStoredEntry[]>();

/** The agent's conversation (mutable: the demo's runtime appends each turn). */
export const conversationOf = (world: DemoWorld, agent: DemoAgent): DemoStoredEntry[] => {
  let entries = conversations.get(agent);
  if (!entries) {
    entries = asConversation(initialEntries(world, agent));
    conversations.set(agent, entries);
  }
  return entries;
};
