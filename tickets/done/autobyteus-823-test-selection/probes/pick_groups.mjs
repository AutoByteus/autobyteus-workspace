// Ask a model to pick test-catalog groups for one ticket.
// usage: AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault node pick_groups.mjs <autobyteus-ts dir> <model> <prompt file> <answer file>
// The prompt file holds the catalog and the ticket's documents; the answer file gets the model's raw reply.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const [tsDir, model, promptFile, answerFile] = process.argv.slice(2);
const { LLMFactory } = await import(pathToFileURL(path.join(tsDir, 'dist/llm/llm-factory.js')).href);
const { LLMUserMessage } = await import(pathToFileURL(path.join(tsDir, 'dist/llm/user-message.js')).href);

const llm = await LLMFactory.createLLM(model);
const started = Date.now();
const response = await llm.sendUserMessage(new LLMUserMessage({ content: readFileSync(promptFile, 'utf8') }));
writeFileSync(answerFile, response.content);
const usage = response.usage ?? {};
console.log(JSON.stringify({ seconds: (Date.now() - started) / 1000, prompt_tokens: usage.prompt_tokens ?? usage.promptTokens, completion_tokens: usage.completion_tokens ?? usage.completionTokens }));
if (typeof llm.cleanup === 'function') await llm.cleanup();
