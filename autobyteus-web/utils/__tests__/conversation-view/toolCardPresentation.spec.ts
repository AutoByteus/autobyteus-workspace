import { describe, expect, it } from 'vitest';
import { TOOL_SUMMARY_ARGUMENT_KEYS } from '@autobyteus/agent-presentation-contracts';
import {
  buildEventMonitorPageToolCardPresentation,
  buildToolCardPresentation,
  getToolCardPresentationWitnessValues,
} from '../../toolCardPresentation';

const toolSegment = (overrides: Record<string, unknown> = {}) => ({
  type: 'tool_call' as const,
  invocationId: 'tool-1',
  toolName: 'search',
  arguments: { query: 'weather' },
  status: 'parsing' as const,
  approvalTarget: null,
  logs: [],
  result: null,
  error: null,
  rawContent: '',
  ...overrides,
});

describe('toolCardPresentation', () => {
  it('maps statuses by the indicator visual and interaction equivalence classes', () => {
    const parsing = buildToolCardPresentation(toolSegment({ status: 'parsing' }));
    const executing = buildToolCardPresentation(toolSegment({ status: 'executing' }));
    const parsed = buildToolCardPresentation(toolSegment({ status: 'parsed' }));
    const interrupted = buildToolCardPresentation(toolSegment({ status: 'interrupted' }));

    expect(parsing.statusKey).toBe('running');
    expect(executing.statusKey).toBe('running');
    expect(parsed.statusKey).toBe('default');
    // autobyteus-609 D-D: a call the run's stop interrupted has its own key (the card shows the stop icon).
    expect(interrupted.statusKey).toBe('interrupted');
  });

  it('uses the terminal command fallback without hiding other argument summaries when the fallback is empty', () => {
    const fallback = buildToolCardPresentation({
      ...toolSegment(),
      type: 'terminal_command',
      toolName: '',
      arguments: { cmd: 'ignored because the top-level fallback has priority' },
      command: 'printf fallback',
    } as any);
    const argumentSummary = buildToolCardPresentation({
      ...toolSegment(),
      type: 'terminal_command',
      toolName: '',
      arguments: { query: 'retained summary' },
      command: '',
    } as any);

    expect(fallback.summary?.text).toBe('printf fallback');
    expect(argumentSummary.summary?.text).toBe('retained summary');
  });

  it('exposes approval target primitives only while the inline action is rendered', () => {
    const target = { agentRunId: 'member-run-a' };
    const awaiting = buildToolCardPresentation(toolSegment({
      status: 'awaiting-approval',
      approvalTarget: target,
    }));
    const approved = buildToolCardPresentation(toolSegment({
      status: 'approved',
      approvalTarget: target,
    }));

    expect(awaiting.approvalTarget).toEqual(target);
    expect(getToolCardPresentationWitnessValues(awaiting)).toContain('member-run-a');
    expect(approved.approvalTarget).toBeNull();
    expect(approved.approvalTargetPrimitives).toEqual([]);
  });

  it('keeps Activity-only failure detail out of the compact center presentation and witness', () => {
    const diagnostic = 'first line\ncomplete Activity diagnostic\nExit code: 23';
    const presentation = buildToolCardPresentation(toolSegment({
      status: 'error',
      error: diagnostic,
    }));

    expect(presentation).not.toHaveProperty('errorMessage');
    expect(getToolCardPresentationWitnessValues(presentation)).not.toContain(diagnostic);
    expect(presentation.statusKey).toBe('error');
  });

  // autobyteus-590 D-2a: the conversation's tool cards read the shared summary, so they show the agent tools' recipient and
  // Task, and a command without its leading cd (the full command stays in the title).
  it('a card names whom an agent tool addresses and which Task, and drops a leading cd from a command', () => {
    expect(buildToolCardPresentation(toolSegment({ toolName: 'send_message_to', arguments: { recipient_address: '/architecture_reviewer', content: 'Review it.' } })).summary)
      .toEqual({ kind: 'text', text: '→ /architecture_reviewer', title: '→ /architecture_reviewer' });
    expect(buildToolCardPresentation(toolSegment({ toolName: 'update_task', arguments: { task_id: 'autobyteus-590', status: 'DONE' } })).summary?.text)
      .toBe('autobyteus-590');
    const command = buildToolCardPresentation({ ...toolSegment(), type: 'terminal_command', toolName: 'run_bash', arguments: { command: 'cd /Users/me/repo && pnpm test' }, command: '' } as any);
    expect(command.summary).toEqual({ kind: 'command', text: 'pnpm test', title: 'cd /Users/me/repo && pnpm test' });
  });

  it('an event monitor page card drops a leading cd too', () => {
    const card = buildEventMonitorPageToolCardPresentation({ invocationId: 'i-1', toolName: 'run_bash', statusKey: 'success', summaryArgs: { command: 'cd /w && make build' }, approvalTarget: null });
    expect(card.summary).toEqual({ kind: 'command', text: 'make build', title: 'cd /w && make build' });
  });

  // autobyteus-609 D-E (AC-E): an earlier page's card gets the node's summary arguments, the call's values for the shared
  // keys (TOOL_SUMMARY_ARGUMENT_KEYS); it shows the live card's summary for the same call.
  it.each([
    ['send_message_to', { recipient_address: '/architecture_reviewer', content: 'Review it.' }],
    ['get_project_task', { task_id: 'autobyteus-609' }],
    ['run_command', { CommandLine: 'cd /w && pnpm test', Cwd: '/w' }],
    ['view_file', { AbsolutePath: '/w/docs/plan.md', StartLine: 1 }],
    ['search_web', { query: 'cats', hidden: { deep: true } }],
    ['list_tabs', { limit: 3 }],
  ] as const)('%s: the page card shows the live card\'s summary', (toolName, args) => {
    const sharedKeys = new Set<string>(Object.values(TOOL_SUMMARY_ARGUMENT_KEYS).flat());
    const summaryArgs = Object.fromEntries(Object.entries(args).filter(([key, value]) => sharedKeys.has(key) && typeof value === 'string')) as Record<string, string>;
    const live = buildToolCardPresentation(toolSegment({ toolName, arguments: args }));
    const page = buildEventMonitorPageToolCardPresentation({ invocationId: 'i-1', toolName, statusKey: 'success', summaryArgs, approvalTarget: null });
    expect(page.summary).toEqual(live.summary);
  });

  it('offers Open computer on a successful create_computer only, from a native, MCP or JSON-text result (autobyteus-739)', () => {
    const created = { computerId: 'cmp_0a1b2c3d4e', workspaceFolder: '/w', sharedFolders: [], node: null };
    const open = { kind: 'open-computer', computerId: 'cmp_0a1b2c3d4e' };
    for (const result of [
      created,
      JSON.stringify(created),
      { content: [{ type: 'text', text: JSON.stringify(created) }], structuredContent: created },
      { content: [{ type: 'text', text: JSON.stringify(created) }] },
    ]) {
      const presentation = buildToolCardPresentation(toolSegment({ toolName: 'create_computer', status: 'success', result }));
      expect(presentation.action).toEqual(open);
      expect(getToolCardPresentationWitnessValues(presentation)).toEqual(expect.arrayContaining(['open-computer', 'cmp_0a1b2c3d4e']));
    }
    const refusal = { error: { code: 'COMPUTER_LIMIT_REACHED', message: 'limit' } };
    expect(buildToolCardPresentation(toolSegment({ toolName: 'create_computer', status: 'error', result: refusal })).action).toBeNull();
    expect(buildToolCardPresentation(toolSegment({ toolName: 'create_computer', status: 'executing' })).action).toBeNull();
    expect(buildToolCardPresentation(toolSegment({ toolName: 'run_in_computer', status: 'success', result: created })).action).toBeNull();
    expect(buildEventMonitorPageToolCardPresentation({
      invocationId: 'i-1', toolName: 'create_computer', statusKey: 'success', summaryArgs: {}, approvalTarget: null,
    }).action).toBeNull();
  });
});

describe('delegation facts on tool cards', () => {
  const launch = { name: 'reviewer', runtime: 'codex_app_server', model: 'review', chosen_by: 'delegator', chooser: 'manager' };
  const success = { delegated: true, target_kind: 'agent', launches: [launch] };
  const card = (result: unknown) => buildToolCardPresentation(toolSegment({ toolName: 'delegate_task', status: 'success', result }));
  it('uses the same entries for native, MCP and restored text, including the witness', () => {
    for (const result of [success, JSON.stringify(success), { structuredContent: success },
      JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(success) }] })]) {
      const shown = card(result);
      expect(shown.launches?.entries).toMatchObject([{ name: 'reviewer', model: 'review', chooser: 'manager' }]);
      expect(getToolCardPresentationWitnessValues(shown)).toContain('manager');
    }
  });
  it('reads AGY success output with the same native, JSON and MCP rules, live or stored', () => {
    for (const output of [success, JSON.stringify(success), { structuredContent: success },
      { content: [{ type: 'text', text: JSON.stringify(success) }] }]) {
      const wrapped = { provider_state: 'DONE', output };
      expect(card(wrapped).launches).toEqual(card(success).launches);
      expect(card(JSON.stringify(wrapped)).launches).toEqual(card(success).launches);
    }
  });
  it('does not unwrap failed, incomplete, unmarked or malformed outputs or show another tool’s launches', () => {
    for (const result of [{ provider_state: 'ERROR', output: success }, { provider_state: 'RUNNING', output: success },
      { output: success }, { provider_state: 'DONE', output: 'bad json' }, { provider_state: 'DONE', output: { delegated: true } }]) {
      expect(card(result).launches).toBeNull();
    }
    const result = { provider_state: 'DONE', output: success };
    expect(buildToolCardPresentation(toolSegment({ toolName: 'delegate_task', status: 'error', result })).launches).toBeNull();
    expect(buildToolCardPresentation(toolSegment({ toolName: 'other', status: 'success', result })).launches).toBeNull();
  });
  it('does not infer a launch for older calls, existing runs or refusals', () => {
    for (const result of [{ delegated: true }, { ...success, delegated: false }, { ...success, launches: [] }, 'broken']) {
      expect(card(result).launches).toBeNull();
    }
  });
});

it('uses the request itself as the compact summary, never a guess about an unreadable call', () => {
  const summary = (args: object) => buildToolCardPresentation(toolSegment({
    toolName: 'request_user_action', status: 'success', arguments: args,
  })).summary;
  expect(summary({ action: 'answer_questions', questions: [{ text: 'Where?' }] })?.text).toBe('Where?');
  expect(summary({ action: 'answer_questions', questions: [{ text: 'Where?' }, { text: 'When?' }] })?.text).toBe('1. Where? 2. When?');
  expect(summary({ action: 'review', links: ['https://example.com/', 'http://example.org/plan'], reference_files: ['C:\\a\\b.md'] }))
    .toMatchObject({ text: 'example.com, example.org/plan, b.md', title: 'https://example.com/\nhttp://example.org/plan\nC:\\a\\b.md' });
  expect(summary({ action: 'other', action_name: 'Sign in', description: 'First' })?.text).toBe('Sign in');
  expect(summary({ action: 'review_files', reference_files: ['/a'] })).toBeNull();
  expect(summary({ action: 'answer_questions', questions: [{ text: '?', choices: ['A', 'B'], recommended: 'C' }] })).toBeNull();
});
