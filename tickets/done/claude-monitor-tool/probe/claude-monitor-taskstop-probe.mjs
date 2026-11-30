// autobyteus-622 probe: how Claude's Monitor and TaskStop behave inside an SDK streaming session.
// Usage: node claude-monitor-taskstop-probe.mjs OUT.jsonl "<prompt>" WAIT_MS  (uses the machine's Claude CLI login, as AutoByteus does by default)
import { query } from '/Users/normy/autobyteus_org/autobyteus-workspace-superrepo/autobyteus-server-ts/node_modules/@anthropic-ai/claude-agent-sdk/sdk.mjs';
import fs from 'node:fs';
const out = fs.createWriteStream(process.argv[2]);
const prompt = process.argv[3];
const waitMs = Number(process.argv[4] || 60000);
async function* input() {
  yield { type: 'user', message: { role: 'user', content: prompt }, parent_tool_use_id: null, session_id: '' };
  await new Promise((r) => setTimeout(r, waitMs));
}
const q = query({ prompt: input(), options: {
  model: 'claude-haiku-4-5', cwd: '/tmp/mon622probe', permissionMode: 'default',
  tools: ['Bash', 'Read', 'Monitor', 'TaskStop'],
  canUseTool: async (_name, input) => ({ behavior: 'allow', updatedInput: input }),
  settingSources: [], includePartialMessages: false,
}});
const t0 = Date.now();
for await (const m of q) {
  const rec = { t: Date.now() - t0, type: m.type, subtype: m.subtype ?? null };
  if (m.type === 'system' && m.subtype === 'init') rec.tools = m.tools;
  if (m.type === 'assistant' || m.type === 'user') rec.content = (m.message?.content ?? []).map((b) => typeof b === 'string' ? b.slice(0,200) : ({ type: b.type, name: b.name, input: b.input, text: (b.text ?? (typeof b.content === 'string' ? b.content : JSON.stringify(b.content ?? ''))).slice?.(0, 400), is_error: b.is_error }));
  if (m.type === 'system' && m.subtype !== 'init') rec.frame = JSON.stringify(m).slice(0, 700);
  if (m.type === 'result') { rec.origin = m.origin ?? null; rec.result = String(m.result ?? '').slice(0, 300); }
  out.write(JSON.stringify(rec) + '\n');
}
out.end();
