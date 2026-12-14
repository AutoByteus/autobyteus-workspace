import { describe, expect, it } from 'vitest';
import { AgentStatus } from '~/types/agent/AgentStatus';
import { displayedRunStatus } from '../../runStatusDisplay';

// autobyteus-83 SR-006/SR-007: Offline stays "not live"; only the shown status word reads Error for a stopped failed run.
describe('displayedRunStatus', () => {
  it('an Offline run whose latest failure is open reads Error', () => {
    expect(displayedRunStatus(AgentStatus.Offline, true)).toBe(AgentStatus.Error);
    expect(displayedRunStatus('offline', true)).toBe(AgentStatus.Error);
  });

  it('every other status shows as it is, whatever the flag (a live agent repeats status === error, and nothing else reads the flag)', () => {
    for (const status of [AgentStatus.Idle, AgentStatus.Running, AgentStatus.Initializing, AgentStatus.Error]) {
      expect(displayedRunStatus(status, true)).toBe(status);
      expect(displayedRunStatus(status, false)).toBe(status);
    }
    expect(displayedRunStatus(AgentStatus.Offline, false)).toBe(AgentStatus.Offline);
    expect(displayedRunStatus(AgentStatus.Offline, null)).toBe(AgentStatus.Offline);
    expect(displayedRunStatus(AgentStatus.Offline, undefined)).toBe(AgentStatus.Offline);
  });

  it('a missing status is Offline', () => {
    expect(displayedRunStatus(undefined, false)).toBe(AgentStatus.Offline);
    expect(displayedRunStatus(null, true)).toBe(AgentStatus.Offline);
  });
});
