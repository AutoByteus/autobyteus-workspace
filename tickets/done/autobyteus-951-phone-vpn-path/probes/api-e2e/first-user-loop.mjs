// The first-time user: a model with no memory of this product, told only "connect your phone", with two tools and nothing
// else (no shell, no files). The provider key is resolved from the test vault into this process and only sent as a header.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const S = '/private/tmp/951-api.4DpvA9';
const W = '/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-951-phone-vpn-path';
const MODEL = 'gpt-5.5';
const { testSharedVault } = await import(pathToFileURL(path.join(W, 'autobyteus-ts/dist/secrets/test-shared-vault.js')).href);
const key = (await testSharedVault(process.env.AUTOBYTEUS_TEST_VAULT).resolve('provider.openai.api-key')).value;

const log = fs.createWriteStream(path.join(S, 'agent-tools/transcript.txt'), { mode: 0o600 });
const note = (text) => { log.write(`${new Date().toISOString().slice(11, 19)}Z ${text}\n`); };

const prompt = `Connect your phone.

You are sitting at your computer, where AutoByteus is open. Your phone is in your hand. Use the computer and phone tools to see and operate them, and do what the screens tell you. Finish when your phone is connected, or when you cannot go on; then say in a few lines what you did and anything that confused you.`;

const tools = [
  { type: 'function', name: 'computer', description: "Your computer's screen. look: a screenshot and the things you can click. click: click the thing called `target`. scroll: `target` is up or down.",
    parameters: { type: 'object', properties: { action: { type: 'string', enum: ['look', 'click', 'scroll'] }, target: { type: 'string' } }, required: ['action'], additionalProperties: false } },
  { type: 'function', name: 'phone', description: 'Your phone. look: a screenshot and the texts on the screen with their positions. tap: tap the thing called `target`. tap_at: tap at x,y in screen pixels (the screen is 1080x2400). type: type `target`. back, home. apps: the installed apps. open: open the app named `target`. point_camera_at_computer: hold the phone up to the computer screen while a scanner is open on the phone.',
    parameters: { type: 'object', properties: { action: { type: 'string', enum: ['look', 'tap', 'tap_at', 'type', 'back', 'home', 'apps', 'open', 'point_camera_at_computer'] }, target: { type: 'string' }, x: { type: 'integer' }, y: { type: 'integer' } }, required: ['action'], additionalProperties: false } },
];

function run(who, args) {
  const verb = args.action.replace(/_/g, '-');
  const extra = verb === 'tap-at' ? [String(args.x), String(args.y)] : args.target !== undefined ? [String(args.target)] : [];
  let out;
  try {
    out = execFileSync(process.execPath, [path.join(S, 'agent-tools/tool.mjs'), who, verb, ...extra], { encoding: 'utf8', timeout: 180000, env: { PATH: '/usr/bin:/bin', TMPDIR: process.env.TMPDIR, HOME: process.env.HOME, REAL_HOME: process.env.HOME } });
  } catch (error) { out = String(error.stdout || 'That did not work.'); }
  const shot = out.match(/^Screenshot of your (?:computer|phone)[^:]*: (\S+\.png)$/m)?.[1];
  const text = out.replace(/^Screenshot of your (computer|phone)[^:]*: \S+$/m, 'Screenshot of your $1 follows.').trim();
  const content = [{ type: 'input_text', text }];
  if (shot) {
    const small = shot.replace(/\.png$/, '-small.png');
    execFileSync('/usr/bin/sips', ['-Z', who === 'phone' ? '1200' : '1100', shot, '--out', small], { stdio: 'pipe' });
    content.push({ type: 'input_image', image_url: `data:image/png;base64,${fs.readFileSync(small).toString('base64')}` });
  }
  note(`${who} ${verb} ${extra.join(' ')} -> ${text.split('\n')[0]}`);
  return content;
}

const input = [{ role: 'user', content: [{ type: 'input_text', text: prompt }] }];
note(`model ${MODEL}`);
for (let turn = 1; turn <= 90; turn++) {
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { authorization: `Bearer ${key.revealToTrustedConsumer()}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, input, tools, store: false, include: ['reasoning.encrypted_content'], reasoning: { effort: 'medium' }, parallel_tool_calls: false }),
    signal: AbortSignal.timeout(180000),
  });
  const answer = await response.json();
  if (!response.ok) { note(`API ERROR ${response.status} ${answer.error?.message}`); break; }
  input.push(...answer.output);
  for (const item of answer.output) if (item.type === 'message') note(`SAYS: ${item.content.map((part) => part.text ?? '').join(' ')}`);
  const calls = answer.output.filter((item) => item.type === 'function_call');
  if (!calls.length) { note(`END after ${turn} turns`); break; }
  for (const call of calls) input.push({ type: 'function_call_output', call_id: call.call_id, output: run(call.name, JSON.parse(call.arguments)) });
}
log.end();
