import { describe, expect, it } from 'vitest';
import { changesRunComputers, computerIdOfCreateResult } from '../../computerToolResult';

describe('computerToolResult (autobyteus-739)', () => {
  it('reads the computer ID from a native object, an MCP result or JSON text', () => {
    const created = { computerId: 'cmp_0a1b2c3d4e', workspaceFolder: '/w', sharedFolders: [], node: null };
    expect(computerIdOfCreateResult(created)).toBe('cmp_0a1b2c3d4e');
    expect(computerIdOfCreateResult(` ${JSON.stringify(created)} `)).toBe('cmp_0a1b2c3d4e');
    expect(computerIdOfCreateResult({ content: [{ type: 'text', text: JSON.stringify(created) }], structuredContent: created }))
      .toBe('cmp_0a1b2c3d4e');
    expect(computerIdOfCreateResult({ content: [{ type: 'image' }, { type: 'text', text: JSON.stringify(created) }] }))
      .toBe('cmp_0a1b2c3d4e');
  });

  it('reads an AGY computer id only from a completed output', () => {
    const output = { computerId: 'cmp_0a1b2c3d4e' };
    expect(computerIdOfCreateResult({ provider_state: 'DONE', output })).toBe(output.computerId);
    expect(computerIdOfCreateResult({ provider_state: 'ERROR', output })).toBeNull();
  });

  it('reads none from a refusal, an empty or malformed result', () => {
    for (const result of [null, undefined, '', 'not json', '[1]', 42, { error: { code: 'COMPUTER_LIMIT_REACHED' } },
      { computerId: '' }, { computerId: 7 }, { content: [] }, { content: [{ type: 'text', text: '{' }] }]) {
      expect(computerIdOfCreateResult(result), JSON.stringify(result)).toBeNull();
    }
  });

  it('only create_computer, stop_computer and destroy_computer change the computers, by their bare names', () => {
    expect(changesRunComputers('create_computer')).toBe(true);
    expect(changesRunComputers('stop_computer')).toBe(true);
    expect(changesRunComputers('destroy_computer')).toBe(true);
    expect(changesRunComputers('run_in_computer')).toBe(false);
    expect(changesRunComputers('mcp__autobyteus__create_computer')).toBe(false);
  });
});
