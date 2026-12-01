import { describe, expect, it, vi } from 'vitest';
import { createStopWire } from '../fixtures/stop-generation-wire.mjs';

/**
 * The stop probes' wire log (autobyteus-685 C-4, 684 FU-01): a root view's `ROOT_EXECUTION_EVENT` is logged by its type and
 * its event's kind only, never its content; the frames the cases count are logged as before.
 */
/** The parts of the wire a case uses: its log, and `link`, which the module adds after creating the wire. */
type Wire = {
  log: Array<{ type: string; dir: string; [field: string]: unknown }>;
  link: (input: { url: string; sendToPage: (text: string) => void; sendToNode: (text: string) => void; closePage: () => void; closeNode: () => void })
    => { fromPage: (text: string) => void; fromNode: (text: string) => void } | null;
};

describe('stop-generation wire log', () => {
  const linked = (path: string) => {
    const wire = createStopWire() as unknown as Wire;
    const toPage: string[] = [];
    const link = wire.link({ url: `ws://127.0.0.1:1${path}`, sendToPage: (text: string) => toPage.push(text), sendToNode: () => undefined,
      closePage: () => undefined, closeNode: () => undefined })!;
    return { wire, link, toPage };
  };

  it('logs a root execution event by its type and event kind only, and still delivers it whole', async () => {
    vi.useFakeTimers();
    try {
      const { wire, link, toPage } = linked('/ws/agent-org/org-1');
      const frame = { type: 'ROOT_EXECUTION_EVENT', payload: { root_subject_kind: 'agent_org', root_run_id: 'org-1', change_sequence: 7,
        event: { kind: 'agent_presentation', member_address: '/lead', agent_run_id: 'lead-1', message: { type: 'SEGMENT_CONTENT', payload: { delta: 'SECRET-CONTENT' } } } } };
      link.fromNode(JSON.stringify(frame));
      await vi.runAllTimersAsync();
      const entries = wire.log.filter((entry) => entry.type === 'ROOT_EXECUTION_EVENT');
      expect(entries).toEqual([{ at: expect.any(Number), link: expect.any(Number), dir: 'down', url: '/ws/agent-org/org-1', type: 'ROOT_EXECUTION_EVENT', eventKind: 'agent_presentation' }]);
      expect(JSON.stringify(wire.log)).not.toContain('SECRET-CONTENT');
      expect(toPage).toEqual([JSON.stringify(frame)]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('logs the counted frames as before: a Stop up and its answer down', async () => {
    vi.useFakeTimers();
    try {
      const { wire, link } = linked('/ws/agent/run-1');
      link.fromPage(JSON.stringify({ type: 'INTERRUPT_GENERATION', payload: { agent_run_id: 'run-1', command_id: 'c-1' } }));
      link.fromNode(JSON.stringify({ type: 'AGENT_COMMAND_ACK', payload: { command_type: 'INTERRUPT_GENERATION', command_id: 'c-1', state: 'accepted' } }));
      await vi.runAllTimersAsync();
      expect(wire.log.map((entry) => `${entry.dir} ${entry.type}`)).toEqual(['up INTERRUPT_GENERATION', 'node AGENT_COMMAND_ACK', 'down AGENT_COMMAND_ACK']);
    } finally {
      vi.useRealTimers();
    }
  });
});
