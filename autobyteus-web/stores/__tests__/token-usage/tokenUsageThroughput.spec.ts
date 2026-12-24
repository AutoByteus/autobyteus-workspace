import { describe, expect, it } from 'vitest';
import { createTokenUsageThroughput } from '../../tokenUsageThroughput';

const reading = { method: 'generation', output_tokens: 1762, duration_ms: 16_940, model: 'reported-model' } as const;

describe('newest TPS per exact AgentRun', () => {
  it('records the newest server-decided TPS with its reported model', () => {
    const meter = createTokenUsageThroughput();
    expect(meter.getRunTps('run')).toBeNull();
    meter.record('run', reading);
    expect(meter.getRunTps('run')).toEqual({ method: 'generation', outputTokens: 1762, durationMs: 16_940, model: 'reported-model' });
    meter.record('run', { method: 'end_to_end', output_tokens: 300, duration_ms: 4_000, model: null });
    expect(meter.getRunTps(' run ')).toEqual({ method: 'end_to_end', outputTokens: 300, durationMs: 4_000, model: null });
  });

  it('keeps the shown value when a call has no TPS, and keeps runs apart', () => {
    const meter = createTokenUsageThroughput();
    meter.record('run', reading);
    meter.record('run', null);
    expect(meter.getRunTps('run')).toMatchObject({ outputTokens: 1762 });
    expect(meter.getRunTps('other')).toBeNull();
    expect(meter.getRunTps(null)).toBeNull();
  });
});
