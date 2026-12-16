// Probe (autobyteus-127): the Anthropic image limits, measured with a real request through the product's
// AnthropicLLM (renderer + SDK) and the team's test key (never printed). Synthetic images only.
// Each case is one request; a refused request costs nothing, an accepted one a few hundred tokens.
// Run from autobyteus-ts: AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault node <vite-node.mjs> <this file> <outdir> [case ...]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { writeSyntheticPng } from './synthetic-png.ts';

const SRC = process.env.AB_SRC ?? path.resolve('src');
const { AnthropicLLM } = await import(`${SRC}/llm/api/anthropic-llm.ts`);
const { anthropicSupportedModelDefinitions } = await import(`${SRC}/llm/anthropic-supported-model-definitions.ts`);
const { LLMModel } = await import(`${SRC}/llm/models.ts`);
const { LLMConfig } = await import(`${SRC}/llm/utils/llm-config.ts`);
const { Message, MessageRole } = await import(`${SRC}/llm/utils/messages.ts`);

const outDir = process.argv[2] ?? fs.mkdtempSync(path.join(os.tmpdir(), 'ab127-rule-'));
const only = process.argv.slice(3);
const imgDir = path.join(outDir, 'img');
fs.mkdirSync(imgDir, { recursive: true });
const modelId = process.env.AB_MODEL ?? 'claude-sonnet-5-5';
const row = anthropicSupportedModelDefinitions.find((d: any) => d.value === modelId)!;
const llm = new AnthropicLLM(
  new LLMModel({ name: modelId, value: modelId, canonicalName: modelId, provider: row.provider, maxOutputTokens: 256 }),
  new LLMConfig({ extraParams: { thinking_enabled: false } }),
);

type Spec = { w: number; h: number; kind?: 'gradient' | 'noise' };
const small = (n: number): Spec[] => Array.from({ length: n }, () => ({ w: 200, h: 200 }));
const CASES: Record<string, { why: string; images: Spec[] }> = {
  A_21_with_3001: { why: '21 images, one 3001 px wide: many-image limit expected', images: [...small(20), { w: 3001, h: 200 }] },
  B_20_with_3001: { why: '20 images, one 3001 px wide: under the many-image threshold', images: [...small(19), { w: 3001, h: 200 }] },
  C_21_with_3000: { why: '21 images, one exactly 3000 px wide: boundary', images: [...small(20), { w: 3000, h: 200 }] },
  D_21_with_2576: { why: '21 images, one 2576 px wide: the model native long edge', images: [...small(20), { w: 2576, h: 200 }] },
  E_1_with_8001: { why: '1 image 8001 px wide: the general 8000 px limit', images: [{ w: 8001, h: 200 }] },
  F_1_with_7000: { why: '1 image 7000 px wide: accepted alone (downscaled by the provider)', images: [{ w: 7000, h: 200 }] },
  G_1_noise_8MB: { why: '1 noise image of about 8.7 MB (11.6 MB base64): the per-image byte limit', images: [{ w: 1700, h: 1700, kind: 'noise' }] },
  H_1_noise_7MB: { why: '1 noise image of about 7.2 MB (9.6 MB base64): just under 10 MB base64', images: [{ w: 1550, h: 1550, kind: 'noise' }] },
};

const results: any[] = [];
for (const [name, spec] of Object.entries(CASES)) {
  if (only.length && !only.includes(name)) continue;
  const messages: any[] = [new Message(MessageRole.SYSTEM, { content: 'Answer with the single word OK.' })];
  const files = spec.images.map((image, i) =>
    writeSyntheticPng(path.join(imgDir, `${name}-${i}.png`), image.w, image.h, image.kind ?? 'gradient', i));
  files.forEach((file, i) => {
    messages.push(new Message(MessageRole.USER, { content: `Picture ${i + 1}.`, image_urls: [file.file] }));
    messages.push(new Message(MessageRole.ASSISTANT, { content: 'Noted.' }));
  });
  messages.push(new Message(MessageRole.USER, { content: 'Reply OK.' }));
  const entry: any = { case: name, why: spec.why, images: files.length,
    largest: files.reduce((m, f) => Math.max(m, f.width, f.height), 0),
    largestFileBytes: files.reduce((m, f) => Math.max(m, f.bytes), 0) };
  try {
    let text = '';
    for await (const chunk of llm.streamMessages(messages, {}, {})) text += chunk.content ?? '';
    entry.ok = true;
    entry.reply = text.slice(0, 40);
  } catch (error: any) {
    entry.ok = false;
    entry.error = String(error?.message ?? error).replace(/req_[A-Za-z0-9]+/g, 'req_…').slice(0, 600);
  }
  results.push(entry);
  console.log(JSON.stringify(entry));
}
fs.writeFileSync(path.join(outDir, 'provider-rule-probe.json'),
  JSON.stringify({ at: new Date().toISOString(), modelId, results }, null, 2));
console.log('wrote', path.join(outDir, 'provider-rule-probe.json'));
