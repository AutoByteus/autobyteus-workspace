// Offline: point only at a test-owned production deploy and the synthetic fixtures from the design probes.
// node built-image-fit.mjs <pnpm-deployed server> <probe folder> photo|history
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { Worker } from 'node:worker_threads';

const [server, fixtures, mode] = process.argv.slice(2);
const pkg = fs.realpathSync(path.join(server, 'node_modules/autobyteus-ts'));
assert.ok(pkg.startsWith(path.resolve(server) + path.sep));
console.log(process.version, mode, 'deployed runtime:', pkg);
const source = path.join(pkg, 'dist/llm');
const { sanitizeMediaInputMessages } = await import(source + '/utils/media-input-sanitizer.js');
const { Message, MessageRole } = await import(source + '/utils/messages.js');
const { AnthropicPromptRenderer } = await import(source + '/prompt-renderers/anthropic-prompt-renderer.js');
const { anthropicSupportedModelDefinitions } = await import(source + '/anthropic-supported-model-definitions.js');
const { LLMModel } = await import(source + '/models.js');
const row = anthropicSupportedModelDefinitions.find(r => r.value === 'claude-sonnet-5-5');
const model = new LLMModel({ ...row, multimodalCapabilities: row.staticMetadata.multimodalCapabilities });
const renderer = new AnthropicPromptRenderer();

const dependency = (from, name) => fs.realpathSync(path.join(path.dirname(from), name));
const sizePkg = dependency(pkg, 'image-size');
const { imageSize } = await import(sizePkg + '/dist/esm/index.js');

if (mode === 'photo') {
  const seen = new Set();
  const native = [];
  function inspect(folder) {
    if (seen.has(folder)) return;
    seen.add(folder);
    assert.ok(folder.startsWith(path.resolve(server) + path.sep));
    const { name, version, dependencies } = JSON.parse(fs.readFileSync(folder + '/package.json'));
    console.log(name, version);
    for (const file of fs.readdirSync(folder, { recursive: true })) {
      if (file.endsWith('.node')) native.push(file);
    }
    const root = name.startsWith('@') ? path.dirname(folder) : folder;
    for (const child of Object.keys(dependencies ?? {})) inspect(dependency(root, child));
  }
  for (const name of ['image-size', '@jimp/core', '@jimp/js-jpeg', '@jimp/js-png', '@jimp/js-gif', '@jimp/wasm-webp', '@jimp/plugin-resize']) {
    inspect(dependency(pkg, name));
  }
  assert.deepEqual(native, []);
  console.log('Image fitting dependency closure:', seen.size, 'packages, 0 .node files');
}

let posts = 0;
const post = Worker.prototype.postMessage;
Worker.prototype.postMessage = function (...args) { posts++; return post.apply(this, args); };
const image = file => new Message(MessageRole.USER, { content: 'Inspect.', image_urls: [file] });
const time = async (messages, facts) => {
  const start = performance.now();
  const result = await sanitizeMediaInputMessages(messages, facts);
  const end = performance.now();
  assert.deepEqual(result.diagnostics, []);
  const rendered = await renderer.render(result.outboundMessages);
  const finish = performance.now();
  const blocks = rendered.flatMap(m => m.content.filter(p => p.type === 'image').map(p => p.source));
  assert.equal(blocks.length, messages.length);
  const fit = facts.imageSendLimits !== null;
  const digest = createHash('sha256');
  const shapes = new Set();
  for (const { data, media_type } of blocks) {
    const { type, width, height } = imageSize(Buffer.from(data, 'base64'));
    assert.equal(media_type, type === 'jpg' ? 'image/jpeg' : 'image/' + type);
    if (fit) {
      assert.ok(Math.max(width, height) <= 2576 && data.length <= 5 * 1024 * 1024);
    }
    digest.update(data);
    shapes.add(width + 'x' + height + ' ' + type);
  }
  return { ms: +(end - start).toFixed(1), totalMs: +(finish - start).toFixed(1), count: blocks.length,
    shapes: [...shapes], digest: digest.digest('hex'), posts };
};

const library = name => image(path.join(fixtures, 'libimgs', name));
const snapshot = JSON.parse(fs.readFileSync(path.join(fixtures, 'stuck-pristine/memory/agents/agent_probe/working_context_snapshot.json')));
const messages = mode === 'photo'
  ? [library('photo-4032x3024.jpg')]
  : [...snapshot.messages.flatMap(m => m.image_urls ?? []), path.join(fixtures, 'stuck/workspace-images/image-31.png')].map(image);
assert.equal(messages.length, mode === 'photo' ? 1 : 31);
const cold = await time(messages, model);
console.log('Cold sanitizer, +renderer (ms):', JSON.stringify(cold));
assert.equal(posts, messages.length);
const warm = [];
const plain = [];
for (let i = 0; i < 5; i++) {
  const cached = await time(messages, model);
  assert.equal(cached.digest, cold.digest);
  assert.equal(posts, messages.length);
  warm.push(cached);
  plain.push(await time(messages, { multimodalCapabilities: model.multimodalCapabilities, imageSendLimits: null }));
}
const median = ns => ns.toSorted((a, b) => a - b)[2];
for (const key of ['ms', 'totalMs']) {
  const a = warm.map(item => item[key]);
  const b = plain.map(item => item[key]);
  console.log(key, JSON.stringify({ warm: a, withoutLimits: b, addedMedian: +(median(a) - median(b)).toFixed(1), posts }));
}
if (mode === 'photo') {
  const more = ['photo-4000x3000.webp', 'photo-3500x2000.gif', 'noise-2000x2000.png'].map(library);
  console.log('WebP, GIF and noise:', JSON.stringify(await time(more, model)));
}
