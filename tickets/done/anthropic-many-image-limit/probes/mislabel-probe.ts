// Probe (autobyteus-127, design): does Anthropic refuse an image whose file extension names another format than its
// bytes (the renderer labels a path's media_type from its extension)? Synthetic images only; test vault key, never printed.
// Run from autobyteus-ts: AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault node <vite-node.mjs> <this file> <jpeg-bytes.png> <png-bytes.jpg>
const SRC = process.env.AB_SRC ?? (await import('node:path')).resolve('src');
const { AnthropicLLM } = await import(`${SRC}/llm/api/anthropic-llm.ts`);
const { LLMModel } = await import(`${SRC}/llm/models.ts`);
const { LLMConfig } = await import(`${SRC}/llm/utils/llm-config.ts`);
const { LLMProvider } = await import(`${SRC}/llm/providers.ts`);
const { Message, MessageRole } = await import(`${SRC}/llm/utils/messages.ts`);
const modelId = 'claude-sonnet-5-5';
const llm = new AnthropicLLM(
  new LLMModel({ name: modelId, value: modelId, canonicalName: modelId, provider: LLMProvider.ANTHROPIC, maxOutputTokens: 64 }),
  new LLMConfig({ extraParams: { thinking_enabled: false } }),
);
for (const file of process.argv.slice(2)) {
  const messages = [
    new Message(MessageRole.SYSTEM, { content: 'Answer with the single word OK.' }),
    new Message(MessageRole.USER, { content: 'Reply OK.', image_urls: [file] }),
  ];
  try {
    let text = '';
    for await (const chunk of llm.streamMessages(messages, {}, {})) text += chunk.content ?? '';
    console.log(JSON.stringify({ file: file.split('/').pop(), ok: true, reply: text.slice(0, 20) }));
  } catch (error: any) {
    console.log(JSON.stringify({ file: file.split('/').pop(), ok: false, error: String(error?.message ?? error).replace(/req_[A-Za-z0-9]+/g, 'req_…').slice(0, 400) }));
  }
}
