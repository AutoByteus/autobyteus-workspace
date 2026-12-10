// PRB-001 (autobyteus-88): the recorded send_message_to call, reference_files given as JSON text.
import { describe, it, expect } from 'vitest';
const SRC = process.env.ABTS_SRC!;
const { BaseTool } = await import(`${SRC}/tools/base-tool.ts`);
const { ParameterSchema, ParameterDefinition, ParameterType } = await import(`${SRC}/utils/parameter-schema.ts`);

class ProbeTool extends BaseTool {
  static getName() { return 'send_message_to'; }
  static getDescription() { return 'probe'; }
  static getArgumentSchema() {
    return new ParameterSchema([
      new ParameterDefinition({ name: 'content', type: ParameterType.STRING, description: 'c', required: true }),
      new ParameterDefinition({ name: 'reference_files', type: ParameterType.ARRAY, description: 'r', required: false, arrayItemSchema: ParameterType.STRING }),
    ]);
  }
  async _execute(_c: unknown, args: any) { return args; }
}

const recorded = '["/home/autobyteus/workspace/autobyteus-web-prototype-worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/product-ticket.md"]';

describe('PRB-001', () => {
  it('a real array is accepted', async () => {
    const out = await new ProbeTool().execute({ agentId: 'a' }, { content: 'x', reference_files: [JSON.parse(recorded)[0]] });
    expect(out.reference_files).toEqual(JSON.parse(recorded));
  });
  it('the recorded JSON text is accepted as that array (fails on base)', async () => {
    let result: unknown, error: unknown;
    try { result = await new ProbeTool().execute({ agentId: 'a' }, { content: 'x', reference_files: recorded }); } catch (e) { error = e; }
    console.log('RESULT', JSON.stringify(result), 'ERROR', error instanceof Error ? error.message : String(error));
    expect(error).toBeUndefined();
    expect((result as any).reference_files).toEqual(JSON.parse(recorded));
  });
});
