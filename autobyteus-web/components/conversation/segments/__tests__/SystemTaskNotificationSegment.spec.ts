import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import SystemTaskNotificationSegment from '../SystemTaskNotificationSegment.vue';
import { getCatalog } from '~/localization/runtime/catalogRegistry';
import { localizationRuntime } from '~/localization/runtime/localizationRuntime';

const enCatalog = getCatalog('en') as Record<string, string>;
const zhCatalog = getCatalog('zh-CN') as Record<string, string>;

const mountSegment = (content: string, senderId = 'system') => mount(SystemTaskNotificationSegment, {
  props: {
    segment: {
      type: 'system_task_notification',
      senderId,
      content,
      messageId: null,
    },
  },
});

const SKILL_NOTICE = [
  '[Platform notice — skill updated]',
  'The following skills you use changed on disk since you last read them:',
  '- code-review (/skills/code-review/SKILL.md): SKILL.md',
].join('\n');

describe('SystemTaskNotificationSegment', () => {
  it('renders multiline task notification content in normal markdown flow', () => {
    const wrapper = mountSegment([
      'You have a new task.',
      '',
      'Task ID: task_0001',
      '',
      'Task:',
      'Write a summary.',
      '',
      'Reference files:',
      '- /tmp/source.md',
    ].join('\n'));

    const segmentRoot = wrapper.get('[data-testid="system-task-notification-segment"]');

    expect(segmentRoot.classes()).toContain('system-task-notification');
    expect(segmentRoot.attributes('role')).toBe('note');
    expect(segmentRoot.attributes('aria-label')).toBeTruthy();
    expect(wrapper.text()).toContain('You have a new task.');
    expect(wrapper.text()).toContain('Task ID: task_0001');
    expect(wrapper.text()).toContain('Write a summary.');
    expect(wrapper.find('pre').exists()).toBe(false);
  });

  it('does not render the old purple alert card title, icon, or monospace panel', () => {
    const wrapper = mountSegment('Task finished successfully.');
    const html = wrapper.html();

    expect(wrapper.text()).not.toContain('System Task Notification');
    expect(wrapper.text()).not.toContain('System task notification');
    expect(wrapper.text()).not.toContain('📥');
    expect(html).not.toContain('bg-purple-');
    expect(html).not.toContain('border-purple-');
    expect(html).not.toContain('text-purple-');
    expect(html).not.toContain('font-mono');
    expect(wrapper.find('pre').exists()).toBe(false);
  });

  it('uses the markdown renderer for normal message formatting', () => {
    const wrapper = mountSegment('Reference files:\n- [source.md](/tmp/source.md)');

    expect(wrapper.find('.markdown-renderer-segments').exists()).toBe(true);
    expect(wrapper.find('li').text()).toContain('source.md');

    const link = wrapper.get('a');
    expect(link.text()).toBe('source.md');
    expect(link.attributes('href')).toContain('/tmp/source.md');
  });

  it('labels the skill update notice "Skill updated", live or replayed from history', () => {
    for (const wrapper of [
      mountSegment(SKILL_NOTICE, 'system.skill_update_notifier'),
      mountSegment(SKILL_NOTICE, 'system'),
    ]) {
      expect(wrapper.get('[data-testid="system-task-notification-label"]').text()).toBe('Skill updated');
      expect(wrapper.get('[data-testid="system-task-notification-segment"]').attributes('aria-label')).toBe('Skill updated');
      expect(wrapper.text()).toContain('code-review (/skills/code-review/SKILL.md): SKILL.md');
    }
    // autobyteus-585: every notice is labelled; one the label mapping does not name reads "Platform notice"
    expect(mountSegment('Task finished successfully.').get('[data-testid="system-task-notification-label"]').text()).toBe('Platform notice');
  });

  it('renders the per-package changed-files notice as separate paragraphs and one list item per file', () => {
    // The text `buildSkillUpdateNoticeText` produces for one updated package (server, skill-update-notices).
    const wrapper = mountSegment([
      '[Platform notice — skill updated]',
      '',
      'Your skill package `agent-package-creation` has been updated (`/skills/agent-package-creation`).',
      '',
      'Changed files:',
      '- `references/package-anti-patterns.md` (changed)',
      '- `references/new-guide.md` (added)',
      '- `scripts/old.sh` (removed)',
      '',
      'Re-read the updated files before continuing work that relies on this skill.',
      'Removed files are no longer available.',
    ].join('\n'), 'system.skill_update_notifier');

    expect(wrapper.get('[data-testid="system-task-notification-label"]').text()).toBe('Skill updated');
    expect(wrapper.find('pre').exists()).toBe(false);
    expect(wrapper.get('code').text()).toBe('agent-package-creation');
    expect(wrapper.findAll('li').map((item) => item.text())).toEqual([
      'references/package-anti-patterns.md (changed)',
      'references/new-guide.md (added)',
      'scripts/old.sh (removed)',
    ]);
    const paragraphs = wrapper.findAll('p').map((paragraph) => paragraph.text());
    expect(paragraphs.some((text) => text.startsWith('Your skill package') && text.endsWith('(/skills/agent-package-creation).'))).toBe(true);
    expect(paragraphs.some((text) => text.startsWith('Re-read the updated files before continuing work that relies on this skill.'))).toBe(true);
    // The closing lines are not swallowed into the last list item.
    expect(wrapper.findAll('li').at(-1)!.text()).not.toContain('Re-read');
    expect(wrapper.text()).not.toContain('SKILL.md');
  });

  it('shows the changed paths and the skill folder literally (autobyteus-320, AC-009)', () => {
    // The text the server's builder now writes: every path and the folder as inline code.
    const wrapper = mountSegment([
      '[Platform notice — skill updated]',
      '',
      'Your skill package `py-tools` has been updated (`/skills/py_tools`).',
      '',
      'Changed files:',
      '- `references/__init__.py` (added)',
      '- `notes/*draft*.md` (changed)',
      '- ``odd`name.md`` (removed)',
      '',
      'Re-read the updated files before continuing work that relies on this skill.',
    ].join('\n'), 'system.skill_update_notifier');

    expect(wrapper.findAll('li').map((item) => item.text())).toEqual([
      'references/__init__.py (added)',
      'notes/*draft*.md (changed)',
      'odd`name.md (removed)',
    ]);
    expect(wrapper.findAll('code').map((code) => code.text())).toEqual([
      'py-tools', '/skills/py_tools', 'references/__init__.py', 'notes/*draft*.md', 'odd`name.md',
    ]);
    expect(wrapper.find('strong').exists()).toBe(false);
    expect(wrapper.find('em').exists()).toBe(false);
  });

  // The text `buildToolListUpdateNoticeText` produces (server, tool-list-updates).
  const TOOLS_NOTICE = [
    '[Platform notice — tools updated]',
    '',
    'Your tools changed. Now available: get_project_task, send_message_to. No longer available: search_memory.',
  ].join('\n');

  it('labels the tool list notice "Tools updated" and shows only what changed, live or replayed', () => {
    for (const wrapper of [
      mountSegment(TOOLS_NOTICE, 'system.tool_list_update_notifier'),
      mountSegment(TOOLS_NOTICE, 'system'),
    ]) {
      expect(wrapper.get('[data-testid="system-task-notification-label"]').text()).toBe('Tools updated');
      expect(wrapper.get('[data-testid="system-task-notification-segment"]').attributes('aria-label')).toBe('Tools updated');
      expect(wrapper.text()).toContain('Now available: get_project_task, send_message_to. No longer available: search_memory.');
      expect(wrapper.text()).not.toContain('[Platform notice');
      expect(wrapper.text()).not.toContain('Your tools changed.');
    }
  });

  it('labels a delegation\'s work packet "New task" by its sender, live or read back, in both languages, and shows it as written (autobyteus-677 W-1)', async () => {
    const packet = [
      'You have a new task from the agent with sender address "/lead" and sender run id "lead_run_1".',
      'When you finish, or need something you can\'t get yourself, tell that agent using send_message_to with recipient_address set to that sender address or target_agent_run_id set to that sender run id (one of them, not both).',
      '', 'Description:', 'Draft the plan.',
    ].join('\n');
    const wrapper = mountSegment(packet, 'system.task_delegation');
    expect(wrapper.get('[data-testid="system-task-notification-label"]').text()).toBe('New task');
    expect(wrapper.text()).toContain('Draft the plan.');
    expect(wrapper.text()).not.toContain('You'.concat(' avatar'));
    const key = 'workspace.components.conversation.segments.SystemTaskNotificationSegment.newTask';
    expect(enCatalog[key]).toBe('New task');
    expect(zhCatalog[key]).toBe('新任务');
    await localizationRuntime.setPreference('zh-CN');
    try {
      expect(mountSegment(packet, 'system.task_delegation').get('[data-testid="system-task-notification-label"]').text()).toBe('新任务');
    } finally {
      await localizationRuntime.setPreference('en');
    }
  });

  it('labels the account change notice "Account change" by its sender or its header, in both languages (autobyteus-959)', async () => {
    // The text `buildAccountChangeNoticeText` produces. A Team member's live frame has no sender id at the top level, so
    // the header names it there.
    const notice = [
      '[Platform notice — account change]',
      '',
      'The account this agent runs on was switched or signed in again. You were stopped for it and now continue.',
      'If you started any background tasks, they were stopped. Check what you still need: restart it, or continue your work.',
    ].join('\n');
    for (const wrapper of [mountSegment(notice, 'system.account_change'), mountSegment(notice, 'system')]) {
      expect(wrapper.get('[data-testid="system-task-notification-label"]').text()).toBe('Account change');
      expect(wrapper.get('[data-testid="system-task-notification-segment"]').attributes('aria-label')).toBe('Account change');
      expect(wrapper.text()).toContain('You were stopped for it and now continue.');
      expect(wrapper.text()).not.toContain('[Platform notice');
    }
    await localizationRuntime.setPreference('zh-CN');
    try {
      expect(mountSegment(notice, 'system.account_change').get('[data-testid="system-task-notification-label"]').text()).toBe('账号变更');
    } finally {
      await localizationRuntime.setPreference('en');
    }
  });

  it('labels the runtime or model change notice by its sender or its header, in both languages (autobyteus-98)', async () => {
    // The text `buildRuntimeChangeNotice` produces. A Team member's live frame has no sender id at the top level.
    const notice = [
      '[Platform notice — agent runtime or model change]',
      '',
      'You were stopped because your agent runtime or model was being changed, and now continue.',
      'If you started any background tasks, they were stopped. Check what you still need: restart it, or continue your work.',
    ].join('\n');
    for (const wrapper of [mountSegment(notice, 'system.runtime_change'), mountSegment(notice, 'system')]) {
      expect(wrapper.get('[data-testid="system-task-notification-label"]').text()).toBe('Agent runtime or model changed');
      expect(wrapper.text()).toContain('was being changed, and now continue.');
      expect(wrapper.text()).not.toContain('[Platform notice');
    }
    await localizationRuntime.setPreference('zh-CN');
    try {
      expect(mountSegment(notice, 'system.runtime_change').get('[data-testid="system-task-notification-label"]').text())
        .toBe('智能体运行时或模型已更改');
    } finally {
      await localizationRuntime.setPreference('en');
    }
  });

  it('labels the tool list notice in both locales', () => {
    const key = 'workspace.components.conversation.segments.SystemTaskNotificationSegment.toolsUpdated';
    expect(enCatalog[key]).toBe('Tools updated');
    expect(zhCatalog[key]).toBeTruthy();
  });

  it('labels the agent runtime switch marker by its sender and shows the sentence as written, in both languages', () => {
    const wrapper = mountSegment('Agent runtime changed from Claude Agent SDK (sonnet) to Codex App Server (gpt-5).', 'system.runtime_handover');
    expect(wrapper.get('[data-testid="system-task-notification-label"]').text()).toBe(enCatalog['workspace.components.conversation.segments.SystemTaskNotificationSegment.runtimeChanged']);
    expect(enCatalog['workspace.components.conversation.segments.SystemTaskNotificationSegment.runtimeChanged']).toBe('Agent runtime changed');
    expect(zhCatalog['workspace.components.conversation.segments.SystemTaskNotificationSegment.runtimeChanged']).toBeTruthy();
    expect(wrapper.text()).toContain('Agent runtime changed from Claude Agent SDK (sonnet) to Codex App Server (gpt-5).');
  });

  describe('the restart reminder (autobyteus-526 AC-003)', () => {
    const REMINDER = [
      '[Platform notice — application restarted]',
      '',
      'The application restarted at 2026-11-18 05:41 UTC (reason: a restart).',
    ].join('\n');
    const withViewerZone = (zone: string, run: () => void) => {
      const previous = process.env.TZ;
      process.env.TZ = zone;
      try { run(); } finally { if (previous === undefined) delete process.env.TZ; else process.env.TZ = previous; }
    };

    it('shows the restart time in the viewer\'s zone (Europe/Berlin: 06:41 CET), by sender or by header; the segment keeps UTC', () => {
      withViewerZone('Europe/Berlin', () => {
        for (const wrapper of [mountSegment(REMINDER, 'system.restart_resume'), mountSegment(REMINDER)]) {
          const text = wrapper.get('[data-testid="system-task-notification-segment"]').text();
          expect(text).toContain('The application restarted at 18 Nov 2026, 06:41 CET (reason: a restart).');
          expect(text).not.toContain('05:41 UTC');
        }
        const segment = { type: 'system_task_notification', senderId: 'system.restart_resume', content: REMINDER, messageId: 'n1' } as const;
        mount(SystemTaskNotificationSegment, { props: { segment } });
        expect(segment.content).toContain('2026-11-18 05:41 UTC');
      });
    });

    it('leaves another notice\'s UTC text as it is', () => {
      withViewerZone('Europe/Berlin', () => {
        const other = mountSegment('You have a new task. Due 2026-11-18 05:41 UTC.');
        expect(other.text()).toContain('2026-11-18 05:41 UTC');
      });
    });
  });

  // autobyteus-585: every notice is its own labelled row; the label names it, the header line is not repeated.
  describe('labels and row layout (autobyteus-585)', () => {
    const notice = (header: string, body: string) => `${header}\n\n${body}`;
    const CASES: Array<[string, string, string, string]> = [
      // [kind, senderId, content, en label key]
      ['restart', 'system.restart_resume', notice('[Platform notice — application restarted]', 'The application restarted at 2026-11-21 07:32 UTC. Continue your task.'), 'applicationRestarted'],
      ['skill', 'system.skill_update_notifier', notice('[Platform notice — skill updated]', 'Your skill package `x` has been updated.'), 'skillUpdated'],
      ['tools', 'system.tool_list_update_notifier', notice('[Platform notice — tools updated]', 'Your tools changed. Now available: search.'), 'toolsUpdated'],
      ['runtime change', 'system.runtime_handover', 'Agent runtime changed from A to B.', 'runtimeChanged'],
      ['usage-limit continue notice (autobyteus-646)', 'system.usage_limit', 'Continue the task where it was left off.', 'runtimeChanged'],
      ['background tasks', 'system.background_task_notifier', notice('[Platform notice — background tasks finished]', 'build (completed, 3s)'), 'backgroundTasksFinished'],
      ['background tasks, replayed', 'system', notice('[Platform notice — background tasks finished]', 'build (completed, 3s)'), 'backgroundTasksFinished'],
      ['task notice', 'system_task_runner', 'You have a new task.\n\nTask ID: task_0001', 'platformNotice'],
      ['other, unknown sender', 'system.something_new', notice('[Platform notice — something new]', 'Details.'), 'platformNotice'],
    ];
    const KEY = 'workspace.components.conversation.segments.SystemTaskNotificationSegment';

    it.each(CASES)('labels the %s notice in both locales, as its aria-label, and does not repeat the header line', async (_kind, senderId, content, labelKey) => {
      for (const locale of ['en', 'zh-CN'] as const) {
        await localizationRuntime.setPreference(locale);
        try {
          const wrapper = mountSegment(content, senderId);
          const label = getCatalog(locale)[`${KEY}.${labelKey}`];
          expect(label).toBeTruthy();
          expect(wrapper.get('[data-testid="system-task-notification-label"]').text()).toBe(label);
          const root = wrapper.get('[data-testid="system-task-notification-segment"]');
          expect(root.attributes('role')).toBe('note');
          expect(root.attributes('aria-label')).toBe(label);
          expect(wrapper.get('[data-testid="system-task-notification-body"]').text()).not.toContain('[Platform notice');
        } finally {
          await localizationRuntime.setPreference('en');
        }
      }
    });

    it('keeps a body that has no header line as written, and the tools body as only what changed', () => {
      expect(mountSegment('You have a new task.\n\nTask ID: task_0001', 'system_task_runner')
        .get('[data-testid="system-task-notification-body"]').text()).toContain('You have a new task.');
      expect(mountSegment(TOOLS_NOTICE, 'system.tool_list_update_notifier')
        .get('[data-testid="system-task-notification-body"]').text())
        .toBe('Now available: get_project_task, send_message_to. No longer available: search_memory.');
    });

    it('is laid out as its own light turn: an icon where an avatar would be, the label as the phone speaker line', () => {
      const wrapper = mountSegment(TOOLS_NOTICE, 'system.tool_list_update_notifier');
      const root = wrapper.get('[data-testid="system-task-notification-segment"]');
      expect(root.classes()).toContain('conv-turn');
      expect(root.get('.conv-avatar').find('img').exists()).toBe(false);
      expect(root.get('.conv-speaker').text()).toBe('Tools updated');
      expect(root.find('.conv-body').exists()).toBe(true);
      expect(root.html()).not.toMatch(/bg-(purple|amber|blue|indigo)-|border-(purple|amber)-|font-mono/);
    });
  });
});


describe('SystemTaskNotificationSegment: Show the full message (autobyteus-83 REQ-011)', () => {
  const HANDOVER = '[Platform notice — runtime changed]\n\nYour earlier work is in the journals.';
  const mountWith = (preface?: string) => mount(SystemTaskNotificationSegment, { props: { segment: {
    type: 'system_task_notification', senderId: 'system.failed_turn_continue', content: 'Continue the task where it was left off.',
    messageId: 'n1', ...(preface ? { preface } : {}) } } });

  it('offers the preface, a blank line, then the notice\'s text, under the unchanged row', () => {
    const wrapper = mountWith(HANDOVER);
    expect(wrapper.get('[data-testid="system-task-notification-body"]').text()).toBe('Continue the task where it was left off.');
    expect(wrapper.get('[data-testid="full-message-toggle"]').text()).toBe('Show the full message');
    expect(wrapper.get('[data-testid="full-message-text"]').text())
      .toBe(`${HANDOVER}\n\nContinue the task where it was left off.`);
  });

  it('offers nothing on a notice without a preface (a plain Continue)', () => {
    expect(mountWith().find('[data-testid="full-message"]').exists()).toBe(false);
  });
});

describe('the automatic switch notice (autobyteus-771 DEC-025)', () => {
  const content = 'Continue the task where it was left off.';
  const details = {
    kind: 'runtime_switch',
    from: { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.5' },
    to: { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'sonnet', llmConfig: { reasoning_effort: 'high' } },
    chosenBy: 'model_router', reason: 'Strong at code review.', resetAt: '2020-01-18T08:00:00Z',
  };
  const notice = (data?: Record<string, unknown>, preface?: string, senderId = 'system.usage_limit') =>
    mount(SystemTaskNotificationSegment, { props: { segment: {
      type: 'system_task_notification', senderId, content, messageId: 'n1', details: data, preface,
    } } });
  const body = '[data-testid="system-task-notification-body"]';

  it('shows the launches, local reset and router reason instead of the hand-over and continue text', () => {
    const row = notice(details, 'Earlier work.');
    const text = row.get(body).text();
    const time = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
      .format(new Date(details.resetAt));
    expect(text).toContain('Switched from Codex App Server · gpt-5.5 to Claude Agent SDK · sonnet · thinking high.');
    expect(text).toContain(`Codex App Server’s usage limit resets ${time} (local time).`);
    expect(text).toContain('Chosen by the Model Router: Strong at code review.');
    expect(text).not.toContain(content);
    expect(row.get('details').attributes('open')).toBeUndefined();
    expect(row.get('pre').text()).toBe(`Earlier work.\n\n${content}`);
  });

  it.each([
    ['agent_history', 'Chosen from this agent’s history.'],
    ['node_fallback', "Chosen from this node's usable models."],
    ['model_router', 'Chosen by the Model Router.'],
  ])('shows %s without a reset time, a reason or a preface', (chosenBy, choice) => {
    const row = notice({ ...details, chosenBy, reason: null, resetAt: null, to: { ...details.to, llmConfig: {} } });
    expect(row.get(body).text()).toContain(`sonnet. Codex App Server’s usage limit was reached. ${choice}`);
    expect(row.get('pre').text()).toBe(content);
  });

  it('groups Claude thinking settings from the stored launch and keeps other options separate', async () => {
    const llmConfig = { thinking_enabled: true, reasoning_effort: 'high', service_tier: 'fast' };
    const data = { ...details, to: { ...details.to, llmConfig } };
    expect(notice(data).get(body).text()).toContain('sonnet · thinking on, high · service tier: fast.');
    await localizationRuntime.setPreference('zh-CN');
    try {
      expect(notice(data).get(body).text()).toContain('sonnet · 思考强度 开、high · service tier: fast。');
    } finally { await localizationRuntime.setPreference('en'); }
  });

  it('localizes the summary and keeps the reason literal', async () => {
    await localizationRuntime.setPreference('zh-CN');
    try {
      const row = notice({ ...details, reason: '<b>review</b>' });
      expect(row.get(body).text()).toContain('思考强度 high');
      expect(row.get(body).text()).toContain('（本地时间）重置。');
      expect(row.get(body).text()).toContain('由模型路由器选择：<b>review</b>');
      expect(row.find('b').exists()).toBe(false);
      const fallback = notice({ ...details, chosenBy: 'node_fallback', reason: null });
      expect(fallback.get(body).text()).toContain('从此节点可用的模型中选择。');
    } finally { await localizationRuntime.setPreference('en'); }
  });

  it('keeps older, malformed, unrelated and person-initiated notices as written', () => {
    for (const data of [undefined, { ...details, kind: 'other' }, { ...details, chosenBy: 'other' },
      { ...details, resetAt: 'never' }, { ...details, from: {} }, { ...details, reason: {} },
      { ...details, to: { ...details.to, llmConfig: [] } }]) {
      expect(notice(data).get(body).text()).toBe(content);
    }
    const manual = notice(details, undefined, 'system.failed_turn_continue');
    expect(manual.get('.conv-speaker').text()).toBe('Continued after an error');
    expect(manual.get(body).text()).toBe(content);
  });
});
