// Replays the first model request that the logging proxy recorded, straight to the LM Studio host,
// and reports when the model starts answering and what it answers.
// Why: the API-12 gemma run ended with one recorded request and no reply within the run's 600 s cap.
// This tells a slow or looping model apart from a request the platform sent wrongly.
// usage: node api-replay-first-request.mjs <proxy.jsonl> <lm-studio-base-url> [cap-seconds]
// The request is rebuilt from the proxy's record (model, messages, tool definitions); sampling
// parameters the node may add are not recorded, so the replay is an approximation of the node's bytes.
import fs from 'node:fs';

const [, , logPath, base, capArg] = process.argv;
const cap = Number(capArg ?? 300);
const first = JSON.parse(fs.readFileSync(logPath, 'utf8').split('\n').find((l) => l.trim() && !l.includes('_header')));
const body = {
  model: first.model,
  messages: first.messages,
  tools: first.toolDefs.map((d) => ({ type: 'function', function: d })),
  stream: true,
};
const t0 = Date.now();
const at = () => `${((Date.now() - t0) / 1000).toFixed(1)}s`;
const ac = new AbortController();
const timer = setTimeout(() => ac.abort(), cap * 1000);
const acc = { reasoning: '', content: '', tools: {}, finish: null, chunks: 0 };
let firstDelta = null;
let lastReport = 0;
console.log(`replay of request at ${first.at}: model=${first.model} messages=${first.messages.length} tools=${body.tools.length} cap=${cap}s`);
try {
  const res = await fetch(`${base}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: ac.signal,
  });
  console.log(`${at()} http ${res.status}`);
  const dec = new TextDecoder();
  let buf = '';
  for await (const part of res.body) {
    buf += dec.decode(part, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (data === '[DONE]') continue;
      let j;
      try { j = JSON.parse(data); } catch { continue; }
      acc.chunks += 1;
      const ch = j.choices?.[0];
      const d = ch?.delta ?? {};
      if (d.reasoning_content) acc.reasoning += d.reasoning_content;
      if (d.reasoning) acc.reasoning += d.reasoning;
      if (d.content) acc.content += d.content;
      for (const tc of d.tool_calls ?? []) {
        const t = (acc.tools[tc.index ?? 0] ??= { name: '', arguments: '' });
        if (tc.function?.name) t.name += tc.function.name;
        if (tc.function?.arguments) t.arguments += tc.function.arguments;
      }
      if ((d.reasoning_content || d.reasoning || d.content || d.tool_calls) && firstDelta === null) {
        firstDelta = at();
        console.log(`${firstDelta} first delta`);
      }
      if (ch?.finish_reason) acc.finish = ch.finish_reason;
      if (Date.now() - lastReport > 15000) {
        lastReport = Date.now();
        console.log(`${at()} chunks=${acc.chunks} reasoning=${acc.reasoning.length} content=${acc.content.length}`);
      }
    }
  }
  console.log(`${at()} stream ended`);
} catch (e) {
  console.log(`${at()} ${e.name === 'AbortError' ? `ABORTED at the ${cap}s cap, the model had not finished` : `ERROR ${e.message}`}`);
} finally {
  clearTimeout(timer);
}
console.log(JSON.stringify({
  firstDelta,
  chunks: acc.chunks,
  finish: acc.finish,
  reasoningChars: acc.reasoning.length,
  contentChars: acc.content.length,
  toolCalls: Object.values(acc.tools),
  contentHead: acc.content.slice(0, 600),
  reasoningHead: acc.reasoning.slice(0, 600),
  reasoningTail: acc.reasoning.slice(-600),
}, null, 1));
