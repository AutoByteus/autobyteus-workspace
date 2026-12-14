import { describe, expect, it, vi } from 'vitest';
import { createStopWire, lostStopSequence } from '../../fixtures/stop-generation-wire.mjs';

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

/**
 * SGD-05 / SGD-06 (b), a Stop lost on the way (autobyteus-685 E-6, FU-C1): the button is judged on its recorded states from
 * the press on. The recordings are `[ms from the press, label, busy, enabled]`; the drop is at 120 ms.
 */
describe('a lost Stop\'s button sequence', () => {
  const STOP = 'Stop generation';
  const STOPPING = 'Stopping…';
  const SEND = 'Send message';
  const stopping = (at: number) => [at, STOPPING, true, false];
  const offered = (at: number) => [at, STOP, false, true];

  it.each([
    ['a reconnect slower than 300 ms', [stopping(15), offered(900)]],
    ['a reconnect done in 263 ms, before the old 300 ms sample', [stopping(12), offered(263)]],
    ['the pressed Stop still seen first', [[0, STOP, false, true], stopping(14), offered(410)]],
  ])('passes the product\'s sequence: %s', (_case, button) => {
    expect(lostStopSequence(button, 120)).toMatchObject({ ok: true, why: null });
  });

  // Mutated recordings: each wrong sequence fails, and says why.
  it.each([
    ['never "Stopping…"', [offered(300)], 120, 'never "Stopping…"'],
    ['"Stopping…" but not busy', [[15, STOPPING, false, false], offered(300)], 120, 'never "Stopping…"'],
    ['Send between (the run shown stopped)', [stopping(15), [200, SEND, false, true], offered(400)], 120, 'between "Stopping…" and Stop offered again'],
    ['Stop offered again before the drop', [stopping(15), offered(80)], 120, 'before the drop'],
    ['Stop never offered again', [stopping(15)], 120, 'not offered again'],
    ['no drop seen', [stopping(15), offered(300)], null, 'never dropped'],
    ['something else before "Stopping…"', [[5, SEND, false, true], stopping(15), offered(300)], 120, 'before "Stopping…"'],
  ])('fails a wrong sequence: %s', (_case, button, dropAt, why) => {
    const judged = lostStopSequence(button, dropAt as number | null);
    expect(judged.ok).toBe(false);
    expect(judged.why).toContain(why);
  });
});
