import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { findSegmentById, handleSegmentContent, handleSegmentEnd, handleSegmentStart } from '../segmentHandler';
import { getStreamSegmentIdentity } from '../segmentIdentity';
import type { SegmentStartPayload } from '../../protocol/messageTypes';
import type { AgentContext } from '~/types/agent/AgentContext';
import { useAgentActivityStore } from '~/stores/agentActivityStore';

const buildContext = (): AgentContext =>
  ({
    state: {
      runId: 'test-agent-id',
    },
    conversation: {
      messages: [],
      updatedAt: '',
    },
  }) as any;

describe('segmentHandler', () => {
  let mockContext: AgentContext;

  beforeEach(() => {
    setActivePinia(createPinia());
    mockContext = buildContext();
    vi.restoreAllMocks();
  });

  describe('handleSegmentStart', () => {
    it('creates a tool_call conversation segment and seeds Activity state from metadata', () => {
      const payload: SegmentStartPayload = { occurred_at: '2026-11-23T16:55:09.697Z',
        id: 'test-id',
        turn_id: 'turn-1',
        segment_type: 'tool_call',
        metadata: {
          tool_name: 'read_file',
          arguments: { path: '/tmp/readme.md' },
        },
      };

      handleSegmentStart(payload, mockContext);

      const segment = findSegmentById(mockContext, 'test-id') as any;
      expect(segment).toBeTruthy();
      expect(segment.type).toBe('tool_call');
      expect(segment.toolName).toBe('read_file');
      expect(segment.arguments).toEqual({ path: '/tmp/readme.md' });
      expect(mockContext.conversation.messages[0]?.type).toBe('ai');
      expect((mockContext.conversation.messages[0] as any).segments).toHaveLength(1);

      expect(useAgentActivityStore().getToolActivities('test-agent-id')).toEqual([
        expect.objectContaining({
          invocationId: 'test-id',
          toolName: 'read_file',
          type: 'tool_call',
          status: 'parsing',
          arguments: { path: '/tmp/readme.md' },
        }),
      ]);
    });

    it('hydrates tool_call arguments from metadata.arguments/query fields', () => {
      const payload: SegmentStartPayload = { occurred_at: '2026-11-23T16:55:09.697Z',
        id: 'search-call-1',
        turn_id: 'turn-1',
        segment_type: 'tool_call',
        metadata: {
          tool_name: 'search_web',
          arguments: { query: 'Elon Musk latest news' },
          queries: ['Elon Musk latest news', 'Elon Musk Reuters'],
        },
      };

      handleSegmentStart(payload, mockContext);

      const segment = findSegmentById(mockContext, 'search-call-1') as any;
      expect(segment.type).toBe('tool_call');
      expect(segment.toolName).toBe('search_web');
      expect(segment.arguments).toEqual({
        query: 'Elon Musk latest news',
        queries: ['Elon Musk latest news', 'Elon Musk Reuters'],
      });
    });

    it('hydrates tool_call arguments when metadata.arguments is serialized JSON', () => {
      const payload: SegmentStartPayload = { occurred_at: '2026-11-23T16:55:09.697Z',
        id: 'image-call-1',
        turn_id: 'turn-1',
        segment_type: 'tool_call',
        metadata: {
          tool_name: 'generate_image',
          arguments: '{"prompt":"cute otter","output_file_path":"/tmp/cute-otter.png"}',
        },
      };

      handleSegmentStart(payload, mockContext);

      const segment = findSegmentById(mockContext, 'image-call-1') as any;
      expect(segment.toolName).toBe('generate_image');
      expect(segment.arguments).toEqual({
        prompt: 'cute otter',
        output_file_path: '/tmp/cute-otter.png',
      });
    });

    it('does not treat missing tool_name as an Activity-store backend bug', () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const payload: SegmentStartPayload = { occurred_at: '2026-11-23T16:55:09.697Z',
        id: 'test-id-missing',
        turn_id: 'turn-1',
        segment_type: 'tool_call',
        metadata: {},
      };

      handleSegmentStart(payload, mockContext);

      const segment = findSegmentById(mockContext, 'test-id-missing') as any;
      expect(segment).toBeTruthy();
      expect(segment.type).toBe('tool_call');
      expect(segment.toolName).toBe('');
      expect(consoleErrorSpy).not.toHaveBeenCalled();
      expect(useAgentActivityStore().getToolActivities('test-agent-id')).toHaveLength(0);
    });

    it('replaces unknown_tool when a later SEGMENT_START provides the concrete tool name', () => {
      mockContext.conversation.messages.push({
        type: 'ai',
        text: '',
        timestamp: new Date(),
        isComplete: false,
        segments: [
          {
            type: 'tool_call',
            invocationId: 'send-msg-1',
            toolName: 'unknown_tool',
            arguments: {},
            status: 'parsing',
            logs: [],
            result: null,
            error: null,
            rawContent: '',
            _streamSegmentIdentity: {
              id: 'send-msg-1',
              lookupKey: null,
            },
          },
        ],
      } as any);

      handleSegmentStart(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'send-msg-1',
          turn_id: 'turn-1',
          segment_type: 'tool_call',
          metadata: {
            tool_name: 'send_message_to',
            arguments: {
              recipient_address: 'Student',
              content: 'Question for you',
            },
          },
        },
        mockContext,
      );

      const segment = findSegmentById(mockContext, 'send-msg-1') as any;
      expect(segment.toolName).toBe('send_message_to');
      expect(segment.arguments).toEqual({
        recipient_address: 'Student',
        content: 'Question for you',
      });
      expect(useAgentActivityStore().getToolActivities('test-agent-id')).toEqual([
        expect.objectContaining({
          invocationId: 'send-msg-1',
          toolName: 'send_message_to',
          arguments: {
            recipient_address: 'Student',
            content: 'Question for you',
          },
        }),
      ]);
    });

    it('creates write_file/edit_file/run_bash transcript segments from metadata', () => {
      handleSegmentStart(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'test-id-kf',
          turn_id: 'turn-1',
          segment_type: 'write_file',
          metadata: { path: '/tmp/foo.txt' },
        },
        mockContext,
      );
      handleSegmentStart(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'test-id-pf',
          turn_id: 'turn-1',
          segment_type: 'edit_file',
          metadata: { path: '/tmp/bar.txt' },
        },
        mockContext,
      );
      handleSegmentStart(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'test-id-bash',
          turn_id: 'turn-1',
          segment_type: 'run_bash',
          metadata: { command: 'python fibonacci.py' },
        },
        mockContext,
      );

      const writeSegment = findSegmentById(mockContext, 'test-id-kf') as any;
      const editSegment = findSegmentById(mockContext, 'test-id-pf') as any;
      const bashSegment = findSegmentById(mockContext, 'test-id-bash') as any;

      expect(writeSegment.type).toBe('write_file');
      expect(writeSegment.path).toBe('/tmp/foo.txt');
      expect(editSegment.type).toBe('edit_file');
      expect(editSegment.path).toBe('/tmp/bar.txt');
      expect(bashSegment.type).toBe('terminal_command');
      expect(bashSegment.command).toBe('python fibonacci.py');
      expect(bashSegment.arguments).toEqual({ command: 'python fibonacci.py' });

      expect(useAgentActivityStore().getToolActivities('test-agent-id')).toEqual([
        expect.objectContaining({
          invocationId: 'test-id-kf',
          toolName: 'write_file',
          type: 'write_file',
          arguments: { path: '/tmp/foo.txt' },
        }),
        expect.objectContaining({
          invocationId: 'test-id-pf',
          toolName: 'edit_file',
          type: 'edit_file',
          arguments: { path: '/tmp/bar.txt' },
        }),
        expect.objectContaining({
          invocationId: 'test-id-bash',
          toolName: 'run_bash',
          type: 'terminal_command',
          arguments: { command: 'python fibonacci.py' },
        }),
      ]);
    });

    it('deduplicates repeated SEGMENT_START with same id', () => {
      const payload: SegmentStartPayload = { occurred_at: '2026-11-23T16:55:09.697Z',
        id: 'dup-send-message',
        turn_id: 'turn-1',
        segment_type: 'tool_call',
        metadata: {
          tool_name: 'send_message_to',
          arguments: {
            recipient_address: 'Student',
            content: 'hello',
          },
        },
      };

      handleSegmentStart(payload, mockContext);
      handleSegmentStart(payload, mockContext);

      const aiMessage = mockContext.conversation.messages[0] as any;
      expect(aiMessage.segments).toHaveLength(1);
      expect(aiMessage.segments[0].type).toBe('tool_call');
      expect(aiMessage.segments[0].toolName).toBe('send_message_to');
      expect(aiMessage.segments[0].arguments).toEqual({
        recipient_address: 'Student',
        content: 'hello',
      });
      expect(useAgentActivityStore().getToolActivities('test-agent-id')).toHaveLength(1);
    });

    it('deduplicates cross-type start collisions and keeps a single segment', () => {
      handleSegmentStart(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'dup-cross-type',
          turn_id: 'turn-1',
          segment_type: 'tool_call',
          metadata: {
            tool_name: 'send_message_to',
            arguments: { recipient_address: 'Student', content: 'hello' },
          },
        },
        mockContext,
      );

      handleSegmentStart(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'dup-cross-type',
          turn_id: 'turn-1',
          segment_type: 'run_bash',
          metadata: {
            tool_name: 'send_message_to',
            command: 'send_message_to',
          },
        },
        mockContext,
      );

      const aiMessage = mockContext.conversation.messages[0] as any;
      expect(aiMessage.segments).toHaveLength(1);
      expect(aiMessage.segments[0].type).toBe('tool_call');
      expect(aiMessage.segments[0].toolName).toBe('send_message_to');
    });
  });

  describe('handleSegmentContent', () => {
    it('appends adjacent reasoning updates with one normalized id to one think segment', () => {
      handleSegmentContent(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'reasoning-block:test:1',
          turn_id: 'turn-1',
          delta: 'first',
          segment_type: 'reasoning',
        },
        mockContext,
      );
      handleSegmentContent(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'reasoning-block:test:1',
          turn_id: 'turn-1',
          delta: '\n\nsecond',
          segment_type: 'reasoning',
        },
        mockContext,
      );

      const aiMessage = mockContext.conversation.messages[0] as any;
      expect(aiMessage.segments).toHaveLength(1);
      expect(aiMessage.segments[0]).toMatchObject({
        type: 'think',
        content: 'first\n\nsecond',
      });
    });

    it('streams write_file content into the segment state', () => {
      handleSegmentStart(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'seg-write',
          turn_id: 'turn-1',
          segment_type: 'write_file',
          metadata: { path: '/tmp/generated.txt' },
        },
        mockContext,
      );

      handleSegmentContent(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'seg-write',
          turn_id: 'turn-1',
          delta: 'hello',
          segment_type: 'write_file',
        },
        mockContext,
      );

      const segment = findSegmentById(mockContext, 'seg-write') as any;
      expect(segment.originalContent).toBe('hello');
    });

    it('creates a typed late-subscriber segment when canonical content arrives before segment start', () => {
      handleSegmentContent(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'seg-fallback',
          turn_id: 'turn-1',
          delta: 'hello from fallback',
          segment_type: 'text',
        },
        mockContext,
      );

      const aiMessage = mockContext.conversation.messages[0] as any;
      expect(aiMessage.type).toBe('ai');
      expect(aiMessage.segments).toHaveLength(1);
      expect(aiMessage.segments[0].type).toBe('text');
      expect(aiMessage.segments[0].content).toBe('hello from fallback');
      expect(getStreamSegmentIdentity(aiMessage.segments[0])).toEqual({
        turnId: 'turn-1',
        id: 'seg-fallback',
        segmentType: 'text',
        presentationComplete: false,
      });
    });

    it('rejects a conflicting type for the same turn and segment id without mutation', () => {
      handleSegmentContent(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'seg-shared',
          turn_id: 'turn-1',
          delta: 'reasoning burst',
          segment_type: 'reasoning',
        },
        mockContext,
      );

      handleSegmentStart(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'seg-shared',
          turn_id: 'turn-1',
          segment_type: 'run_bash',
          metadata: { command: 'echo shared' },
        },
        mockContext,
      );

      const aiMessage = mockContext.conversation.messages[0] as any;
      expect(aiMessage.segments).toHaveLength(1);
      expect(aiMessage.segments[0].type).toBe('think');
      expect(aiMessage.segments[0].content).toBe('reasoning burst');
      expect(getStreamSegmentIdentity(aiMessage.segments[0])?.segmentType).toBe('reasoning');
      expect(useAgentActivityStore().getToolActivities('test-agent-id')).toEqual([]);
    });

    it('preserves text-tool-text order when text segment ids differ around a tool', () => {
      handleSegmentContent(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'turn-1:claude-text:msg-pre:0',
          turn_id: 'turn-1',
          delta: 'Pre-tool answer. ',
          segment_type: 'text',
        },
        mockContext,
      );
      handleSegmentEnd(
        {
          id: 'turn-1:claude-text:msg-pre:0',
          turn_id: 'turn-1',
        },
        mockContext,
      );

      handleSegmentStart(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'tool-bash-1',
          turn_id: 'turn-1',
          segment_type: 'tool_call',
          metadata: {
            tool_name: 'Bash',
            arguments: { command: 'pwd' },
          },
        },
        mockContext,
      );
      handleSegmentEnd(
        {
          id: 'tool-bash-1',
          turn_id: 'turn-1',
          metadata: {
            tool_name: 'Bash',
            arguments: { command: 'pwd' },
            result: '/tmp/project',
          },
        },
        mockContext,
      );

      handleSegmentContent(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'turn-1:claude-text:msg-post:0',
          turn_id: 'turn-1',
          delta: 'Post-tool answer.',
          segment_type: 'text',
        },
        mockContext,
      );

      const aiMessage = mockContext.conversation.messages[0] as any;
      expect(aiMessage.segments.map((segment: any) => segment.type)).toEqual([
        'text',
        'terminal_command', // DEC-011: a Bash call draws the terminal card
        'text',
      ]);
      expect(aiMessage.segments[0].content).toBe('Pre-tool answer. ');
      expect(aiMessage.segments[1].toolName).toBe('Bash');
      expect(aiMessage.segments[2].content).toBe('Post-tool answer.');
    });
  });

  describe('handleSegmentEnd', () => {
    it('marks a non-empty reasoning segment presentation-complete through the generic end contract', () => {
      handleSegmentContent(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'reasoning-block:test:1',
          turn_id: 'turn-1',
          delta: 'inspect the tool result',
          segment_type: 'reasoning',
        },
        mockContext,
      );

      const segment = (mockContext.conversation.messages[0] as any).segments[0];
      expect(getStreamSegmentIdentity(segment)?.presentationComplete).toBe(false);

      handleSegmentEnd(
        {
          id: 'reasoning-block:test:1',
          turn_id: 'turn-1',
        },
        mockContext,
      );

      expect(getStreamSegmentIdentity(segment)?.presentationComplete).toBe(true);
      expect((mockContext.conversation.messages[0] as any).segments[0]).toBe(segment);
    });

    it('retains write_file content when the segment ends', () => {
      handleSegmentStart(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'seg-write-end',
          turn_id: 'turn-1',
          segment_type: 'write_file',
          metadata: { path: '/tmp/result.txt' },
        },
        mockContext,
      );

      handleSegmentContent(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'seg-write-end',
          turn_id: 'turn-1',
          delta: 'done',
          segment_type: 'write_file',
        },
        mockContext,
      );

      handleSegmentEnd(
        {
          id: 'seg-write-end',
          turn_id: 'turn-1',
        },
        mockContext,
      );

      const segment = findSegmentById(mockContext, 'seg-write-end') as any;
      expect(segment.originalContent).toContain('done');
    });

    it('removes empty think segment on end', () => {
      handleSegmentStart(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'seg-think-empty',
          turn_id: 'turn-1',
          segment_type: 'reasoning',
        },
        mockContext,
      );

      handleSegmentEnd(
        {
          id: 'seg-think-empty',
          turn_id: 'turn-1',
        },
        mockContext,
      );

      const aiMessage = mockContext.conversation.messages[0] as any;
      expect(aiMessage.segments).toHaveLength(0);
    });

    it('applies end metadata path/patch to edit_file segment only', () => {
      handleSegmentStart(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'seg-edit-meta',
          turn_id: 'turn-1',
          segment_type: 'edit_file',
        },
        mockContext,
      );

      handleSegmentEnd(
        {
          id: 'seg-edit-meta',
          turn_id: 'turn-1',
          metadata: {
            tool_name: 'edit_file',
            path: '/tmp/fibonacci.py',
            patch: '@@ -0,0 +1,3 @@\n+print("fib")',
          },
        },
        mockContext,
      );

      const segment = findSegmentById(mockContext, 'seg-edit-meta') as any;
      expect(segment.type).toBe('edit_file');
      expect(segment.path).toBe('/tmp/fibonacci.py');
      expect(segment.originalContent).toBe('@@ -0,0 +1,3 @@\n+print("fib")');
      expect(segment.arguments?.path).toBe('/tmp/fibonacci.py');
      expect(segment.arguments?.patch).toBe('@@ -0,0 +1,3 @@\n+print("fib")');
      expect(segment.status).toBe('parsed');
    });

    it('applies end metadata command to run_bash segment only', () => {
      handleSegmentStart(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'seg-bash-meta',
          turn_id: 'turn-1',
          segment_type: 'run_bash',
        },
        mockContext,
      );

      handleSegmentEnd(
        {
          id: 'seg-bash-meta',
          turn_id: 'turn-1',
          metadata: {
            tool_name: 'run_bash',
            command: "/bin/bash -lc 'python fibonacci.py'",
          },
        },
        mockContext,
      );

      const segment = findSegmentById(mockContext, 'seg-bash-meta') as any;
      expect(segment.type).toBe('terminal_command');
      expect(segment.command).toBe("/bin/bash -lc 'python fibonacci.py'");
      expect(segment.arguments?.command).toBe("/bin/bash -lc 'python fibonacci.py'");
      expect(segment.status).toBe('parsed');
    });

    it('applies end metadata arguments to tool_call segment only', () => {
      handleSegmentStart(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'seg-tool-meta',
          turn_id: 'turn-1',
          segment_type: 'tool_call',
          metadata: {
            tool_name: 'search_web',
          },
        },
        mockContext,
      );

      handleSegmentEnd(
        {
          id: 'seg-tool-meta',
          turn_id: 'turn-1',
          metadata: {
            tool_name: 'search_web',
            arguments: {
              query: 'Donald Trump latest Reuters',
              queries: ['Donald Trump latest Reuters'],
            },
          },
        },
        mockContext,
      );

      const segment = findSegmentById(mockContext, 'seg-tool-meta') as any;
      expect(segment.type).toBe('tool_call');
      expect(segment.arguments).toEqual({
        query: 'Donald Trump latest Reuters',
        queries: ['Donald Trump latest Reuters'],
      });
      expect(segment.status).toBe('parsed');
    });

    it('names a native call_tool card after the found tool, with its real arguments, at end (autobyteus-515)', () => {
      // The native runtime streams a searchable tool's call as call_tool {name, arguments}; its END names the real tool.
      handleSegmentStart(
        { occurred_at: '2026-11-23T16:55:09.697Z', id: 'seg-call-tool', turn_id: 'turn-1', segment_type: 'tool_call', metadata: { tool_name: 'call_tool' } },
        mockContext,
      );
      handleSegmentContent(
        { occurred_at: '2026-11-23T16:55:09.697Z', id: 'seg-call-tool', turn_id: 'turn-1', delta: '{"name":"update_task","arguments":{"task_id":"autobyteus-77","status":"DONE"}}', segment_type: 'tool_call' },
        mockContext,
      );
      handleSegmentEnd(
        { id: 'seg-call-tool', turn_id: 'turn-1',
          metadata: { tool_name: 'update_task', arguments: { task_id: 'autobyteus-77', status: 'DONE' } } },
        mockContext,
      );

      const segment = findSegmentById(mockContext, 'seg-call-tool') as any;
      expect(segment.type).toBe('tool_call');
      expect(segment.toolName).toBe('update_task');
      expect(segment.arguments).toEqual({ task_id: 'autobyteus-77', status: 'DONE' });
    });

    it('does not downgrade an already-approved tool segment back to parsed on end', () => {
      handleSegmentStart(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'seg-tool-approved',
          turn_id: 'turn-1',
          segment_type: 'tool_call',
          metadata: {
            tool_name: 'speak',
            arguments: {
              text: 'hello world',
              play: true,
            },
          },
        },
        mockContext,
      );

      const segment = findSegmentById(mockContext, 'seg-tool-approved') as any;
      segment.status = 'approved';

      handleSegmentEnd(
        {
          id: 'seg-tool-approved',
          turn_id: 'turn-1',
          metadata: {
            tool_name: 'speak',
            arguments: {
              text: 'hello world',
              play: true,
            },
          },
        },
        mockContext,
      );

      expect(segment.status).toBe('approved');
    });

    it('marks tool segment interrupted from segment-end interruption metadata', () => {
      handleSegmentStart(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'seg-tool-interrupted',
          turn_id: 'turn-1',
          segment_type: 'tool_call',
          metadata: {
            tool_name: 'search_web',
          },
        },
        mockContext,
      );

      handleSegmentContent(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'seg-tool-interrupted',
          turn_id: 'turn-1',
          delta: '{"query":"partial',
          segment_type: 'tool_call',
        },
        mockContext,
      );

      handleSegmentEnd(
        {
          id: 'seg-tool-interrupted',
          turn_id: 'turn-1',
          interrupted: true,
          reason: 'user_interrupt',
          metadata: {
            tool_name: 'search_web',
          },
        },
        mockContext,
      );

      const segment = findSegmentById(mockContext, 'seg-tool-interrupted') as any;
      expect(segment.status).toBe('interrupted');
      expect(segment.error).toBe('user_interrupt');
    });

    it('marks partial tool segment failed from segment-end failure metadata', () => {
      handleSegmentStart(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'seg-tool-failed',
          turn_id: 'turn-1',
          segment_type: 'tool_call',
          metadata: {
            tool_name: 'search_web',
          },
        },
        mockContext,
      );

      handleSegmentContent(
        { occurred_at: '2026-11-23T16:55:09.697Z',
          id: 'seg-tool-failed',
          turn_id: 'turn-1',
          delta: '{"query":"partial',
          segment_type: 'tool_call',
        },
        mockContext,
      );

      handleSegmentEnd(
        {
          id: 'seg-tool-failed',
          turn_id: 'turn-1',
          failed: true,
          error: 'stream exploded',
          metadata: {
            tool_name: 'search_web',
          },
        },
        mockContext,
      );

      const segment = findSegmentById(mockContext, 'seg-tool-failed') as any;
      expect(segment.status).toBe('error');
      expect(segment.error).toBe('stream exploded');
      expect(segment.result).toBeNull();
      expect(useAgentActivityStore().getToolActivities('test-agent-id')).toEqual([
        expect.objectContaining({
          invocationId: 'seg-tool-failed',
          toolName: 'search_web',
          status: 'error',
          error: 'stream exploded',
          result: null,
        }),
      ]);
    });
  });

  describe('autobyteus-688 DEC-011: a generic tool segment draws the card its tool draws', () => {
    const start = (id: string, toolName: string, args: Record<string, string>): SegmentStartPayload => ({
      occurred_at: '2026-12-01T09:00:00.000Z', id, turn_id: 'turn-1', segment_type: 'tool_call', metadata: { tool_name: toolName, arguments: args },
    });

    it('a live Claude Bash, opened as its own generic tool_call segment, draws the terminal card', () => {
      handleSegmentStart(start('toolu-1', 'Bash', { command: 'make build' }), mockContext);
      const segment = findSegmentById(mockContext, 'toolu-1') as any;
      expect(segment.type).toBe('terminal_command');
      expect(segment.toolName).toBe('Bash');
      expect(segment.arguments).toEqual({ command: 'make build' });
      // The stream identity keeps the wire type: the runtime's later frames for the segment still find it.
      expect(getStreamSegmentIdentity(segment)?.segmentType).toBe('tool_call');
      expect(handleSegmentStart(start('toolu-1', 'Bash', { command: 'make build' }), mockContext)).toBe('NONE');
    });

    it('a file write and a file edit from a generic segment draw their cards', () => {
      handleSegmentStart(start('call-write', 'write_file', { path: '/w/notes.md', content: 'hello' }), mockContext);
      handleSegmentStart(start('call-edit', 'edit_file', { path: '/w/notes.md', patch: '@@ -1 +1 @@\n-hello\n+hi' }), mockContext);
      expect((findSegmentById(mockContext, 'call-write') as any).type).toBe('write_file');
      expect((findSegmentById(mockContext, 'call-edit') as any).type).toBe('edit_file');
    });

    it('a generic segment of any other tool stays a generic tool card', () => {
      handleSegmentStart(start('call-read', 'read_file', { path: '/w/readme.md' }), mockContext);
      expect((findSegmentById(mockContext, 'call-read') as any).type).toBe('tool_call');
    });
  });
});

