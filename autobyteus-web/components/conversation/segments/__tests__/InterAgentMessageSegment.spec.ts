import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import InterAgentMessageSegment from '../InterAgentMessageSegment.vue';

describe('InterAgentMessageSegment', () => {
  const baseSegment = {
    type: 'inter_agent_message' as const,
    senderAgentRunId: 'professor_Professor_6151',
    recipientRoleName: 'Student',
    messageType: 'task_assignment',
    content: 'hello',
  };

  it('renders compact sender + content and hides metadata by default', () => {
    const wrapper = mount(InterAgentMessageSegment, {
      props: {
        segment: baseSegment,
      },
    });

    expect(wrapper.text()).toContain('From Professor');
    expect(wrapper.text()).toContain('hello');
    expect(wrapper.text()).not.toContain('Intended role: Student');
    expect(wrapper.find('[data-testid="inter-agent-details"]').exists()).toBe(false);
  });

  it('prefers mapped sender display name over raw member id', () => {
    const wrapper = mount(InterAgentMessageSegment, {
      props: {
        segment: {
          ...baseSegment,
          senderAgentRunId: 'member_6c6718851d8069a3',
        },
        senderDisplayName: 'professor',
      },
    });

    expect(wrapper.text()).toContain('From Professor');
    expect(wrapper.text()).not.toContain('member_6c6718851d8069a3');
  });

  it('uses teammate fallback for machine sender ids when no name mapping exists', () => {
    const wrapper = mount(InterAgentMessageSegment, {
      props: {
        segment: {
          ...baseSegment,
          senderAgentRunId: 'member_6c6718851d8069a3',
        },
      },
    });

    expect(wrapper.text()).toContain('From Teammate');
    expect(wrapper.text()).not.toContain('member_6c6718851d8069a3');
  });

  it('keeps metadata in title tooltip only', () => {
    const wrapper = mount(InterAgentMessageSegment, {
      props: {
        segment: baseSegment,
      },
    });

    const inlineRow = wrapper.get('[data-testid="inter-agent-inline"]');
    expect(inlineRow.attributes('title')).toContain('task_assignment');
    expect(inlineRow.attributes('title')).toContain('Intended role: Student');
  });

  it('renders chevron toggle with collapsed state by default', () => {
    const wrapper = mount(InterAgentMessageSegment, {
      props: {
        segment: baseSegment,
      },
    });

    const toggle = wrapper.get('[data-testid="inter-agent-toggle"]');
    expect(toggle.attributes('aria-expanded')).toBe('false');
    expect(wrapper.find('[data-testid="inter-agent-details"]').exists()).toBe(false);
  });

  it('renders inline and block math with markdown renderer', () => {
    const wrapper = mount(InterAgentMessageSegment, {
      props: {
        segment: {
          ...baseSegment,
          content:
            'Solve this:\n\nLet \\(a,b,c\\) be positive.\n\n\\[\n\\frac{1}{a} + \\frac{1}{b}\\ge 2\n\\]',
        },
      },
    });

    expect(wrapper.find('.katex').exists()).toBe(true);
    expect(wrapper.find('.katex-display').exists()).toBe(true);
  });

  it('keeps file path links intact without misrendering them as math', () => {
    const wrapper = mount(InterAgentMessageSegment, {
      props: {
        segment: {
          ...baseSegment,
          content:
            'Files: [evidence_extract.md](/Users/normy/.autobyteus/server-data/temp_workspace/paul-paper/evidence_extract.md)',
        },
      },
    });

    const link = wrapper.get('a');
    expect(link.text()).toBe('evidence_extract.md');
    expect(link.attributes('href')).toContain('/Users/normy/.autobyteus/server-data/temp_workspace/paul-paper/evidence_extract.md');
    expect(wrapper.find('.katex').exists()).toBe(false);
  });

  it('does not linkify raw absolute file paths in inter-agent message content', () => {
    const wrapper = mount(InterAgentMessageSegment, {
      props: {
        segment: {
          ...baseSegment,
          content:
            'Please inspect /Users/normy/.autobyteus/server-data/temp_workspace/paul-paper/evidence_extract.md before replying.',
        },
      },
    });

    expect(wrapper.text()).toContain('/Users/normy/.autobyteus/server-data/temp_workspace/paul-paper/evidence_extract.md');
    expect(wrapper.find('a').exists()).toBe(false);
    expect(wrapper.find('.katex').exists()).toBe(false);
  });

  it('SR-013: the sender label comes only from the run ID: the lookup by run ID, else the readable run ID', () => {
    const looked = mount(InterAgentMessageSegment, { props: {
      segment: { ...baseSegment, senderAgentRunId: 'pp_9f3a1c', recipientRoleName: '' },
      senderDisplayName: 'product_prototyper',
    } });
    expect(looked.text()).toContain('From Product Prototyper:');
    const readable = mount(InterAgentMessageSegment, { props: {
      segment: { ...baseSegment, senderAgentRunId: 'research_assistant_7f3a', recipientRoleName: '' },
    } });
    expect(readable.text()).toContain('From Research Assistant:');
    expect(readable.text()).not.toContain('7f3a');
  });
});

describe('InterAgentMessageSegment: Show the full message (autobyteus-83 REQ-011)', () => {
  const HANDOVER = '[Platform notice — runtime changed]\n\nYour earlier work is in the journals.';
  const segment = { type: 'inter_agent_message' as const, senderAgentRunId: 'professor_Professor_6151', recipientRoleName: 'Student',
    messageType: 'task_assignment', content: 'Please review.' };

  it('offers the preface then the message when the input carried one, and nothing otherwise', () => {
    const withPreface = mount(InterAgentMessageSegment, { props: { segment: { ...segment, preface: HANDOVER } } });
    expect(withPreface.get('[data-testid="full-message-text"]').text()).toBe(`${HANDOVER}\n\nPlease review.`);
    expect(mount(InterAgentMessageSegment, { props: { segment } }).find('[data-testid="full-message"]').exists()).toBe(false);
  });
});
