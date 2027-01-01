import { describe, expect, it } from 'vitest';
import { AgentStatus } from '~/types/agent/AgentStatus';
import { resolveRunStopAction, hasUnsentInput, hasSendableDraft, resolveAgentPrimaryAction } from '../agentPrimaryAction';

const resolve = (overrides: Partial<Parameters<typeof resolveAgentPrimaryAction>[0]> = {}) =>
  resolveAgentPrimaryAction({
    hasContext: true,
    status: AgentStatus.Idle,
    submissionPending: false,
    interruptPending: false,
    isUploading: false,
    hasDraft: true,
    ...overrides,
  });

describe('resolveAgentPrimaryAction', () => {
  // autobyteus-925 REQ-011: a working agent offers Stop only when there is nothing to send.
  it.each([
    ['a draft', {}, { kind: 'send', enabled: true }],
    ['no draft', { hasDraft: false }, { kind: 'interrupt', enabled: true }],
    ['no draft while a send is pending', { hasDraft: false, submissionPending: true }, { kind: 'interrupt', enabled: true }],
    ['no draft while a file uploads', { hasDraft: false, isUploading: true }, { kind: 'interrupt', enabled: true }],
    ['a draft while a send is pending', { submissionPending: true }, { kind: 'disabled', enabled: false, reason: 'submission_pending' }],
    ['a draft while a file uploads', { isUploading: true }, { kind: 'disabled', enabled: false, reason: 'uploading' }],
    ['a draft while a Stop is pending', { interruptPending: true }, { kind: 'stopping', enabled: false }],
    ['no draft while a Stop is pending', { interruptPending: true, hasDraft: false }, { kind: 'stopping', enabled: false }],
  ])('running with %s', (_case, overrides, action) => {
    expect(resolve({ status: AgentStatus.Running, ...overrides })).toEqual(action);
  });

  it('a Stop pending on a running run is Stopping, disabled (autobyteus-533 REQ-003); off Running it no longer matters', () => {
    expect(resolve({ status: AgentStatus.Running, interruptPending: true })).toEqual({ kind: 'stopping', enabled: false });
    expect(resolve({ status: AgentStatus.Idle, interruptPending: true })).toEqual({ kind: 'send', enabled: true });
  });

  it('keeps initializing and local submission pending disabled', () => {
    expect(resolve({ status: AgentStatus.Initializing })).toEqual({
      kind: 'disabled',
      enabled: false,
      reason: 'initializing',
    });
    expect(resolve({ submissionPending: true })).toEqual({
      kind: 'disabled',
      enabled: false,
      reason: 'submission_pending',
    });
  });

  it('allows send only with context, upload completion, and a non-empty draft', () => {
    expect(resolve()).toEqual({ kind: 'send', enabled: true });
    expect(resolve({ hasContext: false })).toMatchObject({ kind: 'disabled', reason: 'no_context' });
    expect(resolve({ isUploading: true })).toMatchObject({ kind: 'disabled', reason: 'uploading' });
    expect(resolve({ hasDraft: false })).toMatchObject({ kind: 'disabled', reason: 'empty_draft' });
  });

  it('permits retrying from offline and error when the draft is sendable', () => {
    expect(resolve({ status: AgentStatus.Offline })).toEqual({ kind: 'send', enabled: true });
    expect(resolve({ status: AgentStatus.Error })).toEqual({ kind: 'send', enabled: true });
  });
});

describe('hasSendableDraft', () => {
  const draft = (requirement: string, requestedSkillNames: string[] = [], contextFilePaths: unknown[] = []) =>
    ({ requirement, requestedSkillNames, contextFilePaths });

  it('requires typed text or a skill tag; context files alone are not sendable', () => {
    const file = { kind: 'workspace_path', locator: '/tmp/a.png', type: 'Image' };
    expect(hasSendableDraft(draft('', [], [file]))).toBe(false);
    expect(hasSendableDraft(draft('  \n', [], [file]))).toBe(false);
    expect(hasSendableDraft(draft('describe this', [], [file]))).toBe(true);
    expect(hasSendableDraft(draft('', ['writer']))).toBe(true);
    expect(hasSendableDraft(draft(''))).toBe(false);
  });
});

describe('resolveRunStopAction (phone-fold-composer-836: one Stop rule for the box and the folded Stop)', () => {
  it('is Stop while the run works, Stopping once a Stop was sent, and nothing otherwise', () => {
    expect(resolveRunStopAction({ status: AgentStatus.Running, interruptPending: false })).toBe('interrupt');
    expect(resolveRunStopAction({ status: AgentStatus.Running, interruptPending: true })).toBe('stopping');
    for (const status of [AgentStatus.Idle, AgentStatus.Initializing, AgentStatus.Offline, AgentStatus.Error]) {
      expect(resolveRunStopAction({ status, interruptPending: false })).toBeNull();
      expect(resolveRunStopAction({ status, interruptPending: true })).toBeNull();
    }
  });
});

describe('hasUnsentInput (phone-fold-composer-836: the folded box shows a dot)', () => {
  const draft = (requirement: string, requestedSkillNames: string[] = [], contextFilePaths: unknown[] = []) =>
    ({ requirement, requestedSkillNames, contextFilePaths });

  it('counts typed text (whitespace ignored), context files or skill tags', () => {
    const file = { kind: 'workspace_path', locator: '/tmp/a.png', type: 'Image' };
    expect(hasUnsentInput(draft(''))).toBe(false);
    expect(hasUnsentInput(draft('  \n'))).toBe(false);
    expect(hasUnsentInput(draft('half a thought'))).toBe(true);
    expect(hasUnsentInput(draft('', ['writer']))).toBe(true);
    // Files alone wait in the box even though they cannot be sent alone (hasSendableDraft says no).
    expect(hasUnsentInput(draft('', [], [file]))).toBe(true);
    expect(hasSendableDraft(draft('', [], [file]))).toBe(false);
  });
});
