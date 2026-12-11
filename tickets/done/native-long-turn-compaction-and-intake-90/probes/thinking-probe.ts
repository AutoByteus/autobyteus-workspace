// Probe (autobyteus-90): does claude-sonnet-5-5 accept a tool-result continuation after the history in front of the
// tool call changed (a compaction summary) and the tool_use message's thinking was stripped or kept? And does an
// extra user text after tool results (in-turn message) work? Key from the test vault, never printed.
import Anthropic from '/home/autobyteus/workspace/autobyteus-workspace/autobyteus-ts/node_modules/@anthropic-ai/sdk/index.mjs';
const { resolveProviderApiKeyResolver } = await import('/home/autobyteus/workspace/autobyteus-workspace/autobyteus-ts/src/secrets/provider-api-key-resolver.ts');
const secret = await resolveProviderApiKeyResolver().resolve('ANTHROPIC');
const client = new Anthropic({ apiKey: secret.revealToTrustedConsumer() });
const model = 'claude-sonnet-5-5';
const tools = [{ name: 'record_primes', description: 'Record the list of prime numbers found.', input_schema: { type: 'object', properties: { primes: { type: 'array', items: { type: 'integer' } } }, required: ['primes'] } }] as any;
const base = { model, max_tokens: 4000, tools, output_config: { effort: 'high' } } as any;
const task = 'Which of 391, 437, 509, 667, 713, 787, 899, 997 are prime? Work it out carefully, then call record_primes with them, then say done.';
const call = async (label: string, messages: any[]) => {
  try {
    const r: any = await client.messages.create({ ...base, messages });
    console.log(label, 'OK', 'stop', r.stop_reason, 'input_tokens', r.usage.input_tokens, 'blocks', r.content.map((b: any) => b.type).join(','));
    return r;
  } catch (e: any) { console.log(label, 'ERROR', e.status, String(e.message).slice(0, 300)); return null; }
};
const a = await call('A first request', [{ role: 'user', content: task }]);
if (!a) process.exit(1);
const toolUse = a.content.find((b: any) => b.type === 'tool_use');
const thinkingCount = a.content.filter((b: any) => b.type === 'thinking' || b.type === 'redacted_thinking').length;
console.log('A thinking blocks', thinkingCount, 'tool_use', Boolean(toolUse));
if (!toolUse) process.exit(0);
const result = { type: 'tool_result', tool_use_id: toolUse.id, content: 'recorded' };
const stripped = a.content.filter((b: any) => b.type !== 'thinking' && b.type !== 'redacted_thinking');
const summary = { role: 'user', content: '<compaction_summary>Earlier: the user asked to find the primes among 391, 437, 509, 667, 713, 787, 899, 997 and record them with record_primes, then say done.</compaction_summary>' };
await call('B control (unchanged history)', [{ role: 'user', content: task }, { role: 'assistant', content: a.content }, { role: 'user', content: [result] }]);
await call('C summary + tool_use WITHOUT thinking', [summary, { role: 'assistant', content: stripped }, { role: 'user', content: [result] }]);
await call('D summary + tool_use WITH original thinking', [summary, { role: 'assistant', content: a.content }, { role: 'user', content: [result] }]);
await call('E same user msg: tool_result + appended text', [{ role: 'user', content: task }, { role: 'assistant', content: a.content }, { role: 'user', content: [result, { type: 'text', text: 'Message from another agent: also tell me how many primes there are.' }] }]);
await call('F separate consecutive user msg after tool_result', [{ role: 'user', content: task }, { role: 'assistant', content: a.content }, { role: 'user', content: [result] }, { role: 'user', content: 'Message from another agent: also tell me how many primes there are.' }]);
await call('G no thinking original history (strip only)', [{ role: 'user', content: task }, { role: 'assistant', content: stripped }, { role: 'user', content: [result] }]);
