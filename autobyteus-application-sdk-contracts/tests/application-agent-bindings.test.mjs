import test from 'node:test';
import assert from 'node:assert/strict';
import { applicationMemberOfRun } from '../dist/index.js';

const member = (memberAddress, agentRunId) => ({ memberAddress, displayName: memberAddress.slice(1), agentRunId });
const team = (formerMembers) => ({
  runtime: {
    subject: 'TEAM_RUN', teamRunId: 'team-run', definitionId: 'team',
    members: [member('/writer', 'run-writer-new')],
    ...(formerMembers ? { formerMembers } : {}),
  },
});

test('the member of a run is found among the current members and those that left, by run and not by address', () => {
  const binding = team([member('/writer', 'run-writer-old'), member('/checker', 'run-checker')]);
  assert.deepEqual(applicationMemberOfRun(binding, 'run-writer-new'), member('/writer', 'run-writer-new'));
  assert.deepEqual(applicationMemberOfRun(binding, 'run-writer-old'), member('/writer', 'run-writer-old'));
  assert.deepEqual(applicationMemberOfRun(binding, 'run-checker'), member('/checker', 'run-checker'));
});

test('a run that is no member\'s has none: an unknown run, the Team run, and a single Agent\'s run', () => {
  assert.equal(applicationMemberOfRun(team(), 'run-writer-old'), null);
  assert.equal(applicationMemberOfRun(team(), 'team-run'), null);
  const agent = { runtime: { subject: 'AGENT_RUN', agentRunId: 'run-agent', definitionId: 'agent', members: [] } };
  assert.equal(applicationMemberOfRun(agent, 'run-agent'), null);
});
