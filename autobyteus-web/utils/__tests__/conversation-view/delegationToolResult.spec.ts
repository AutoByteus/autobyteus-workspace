import { describe, expect, it } from 'vitest';
import { pendingRemoteStartOfResult } from '../../delegationToolResult';

const PENDING = { delegated: false, pending_start_id: 'ps_1a2b', node: 'docker',
  message: 'Waiting for the person to choose a runtime for builder on node "docker" (1 agent).' };

describe('pendingRemoteStartOfResult (autobyteus-771 UC-007)', () => {
  it('reads a held remote start from the native result, its JSON text, and the MCP structured or text forms', () => {
    const expected = { pendingStartId: 'ps_1a2b', node: 'docker' };
    expect(pendingRemoteStartOfResult(PENDING)).toEqual(expected);
    expect(pendingRemoteStartOfResult(JSON.stringify(PENDING))).toEqual(expected);
    expect(pendingRemoteStartOfResult({ structuredContent: PENDING })).toEqual(expected);
    expect(pendingRemoteStartOfResult({ content: [{ type: 'text', text: JSON.stringify(PENDING) }] })).toEqual(expected);
  });

  it('a started delegation, a plain refusal or a malformed answer is not a held start', () => {
    expect(pendingRemoteStartOfResult({ delegated: true, target_kind: 'agent', target_agent_run_id: 'r1', node: 'docker' })).toBeNull();
    expect(pendingRemoteStartOfResult({ delegated: false, message: 'Refused.' })).toBeNull();
    expect(pendingRemoteStartOfResult({ ...PENDING, pending_start_id: ' ' })).toBeNull();
    expect(pendingRemoteStartOfResult({ ...PENDING, node: undefined })).toBeNull();
    expect(pendingRemoteStartOfResult(null)).toBeNull();
  });
});
