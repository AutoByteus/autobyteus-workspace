// From repository root on Node 22.23: env -i PATH="$PATH" node --experimental-transform-types <this file>
// No server, clients, credentials, inference or processes; actual parsers over repo fixtures.
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const base = resolve('autobyteus-server-ts');
registerHooks({resolve(specifier,context,next) {
  return next(specifier.startsWith('.') && specifier.endsWith('.js') ? specifier.slice(0,-3)+'.ts' : specifier,context);
}});
const src = (file) => import(base+'/src/'+file+'.ts');
const fixture = name => readFileSync(base+'/tests/fixtures/usage-limits/'+name+'.json','utf8');
const {parseCodexUsageLimits} = await src('runtime-management/agent-runtimes/usage-limits/codex-usage-limits');
const {parseClaudeUsageLimits} = await src('runtime-management/agent-runtimes/usage-limits/claude-usage-limits');
const {parseAntigravityUsageLimits} = await src('runtime-management/agent-runtimes/usage-limits/antigravity-usage-limits');
const {resolveLimitCoverage} = await src('available-agent-runtimes/usage-limit-model-matching');
const output = (name,reading,names) => {
 const coverage = resolveLimitCoverage(reading.limits,names.map(name=>({id:name,name})));
 console.log(JSON.stringify({name, note:reading.note, limits:reading.limits.map(({name,remainingPercent,exhausted,resetsAt},i)=>({name,remainingPercent,exhausted,resetsAt,appliesTo:[...coverage.get(reading.limits[i])]}))}));
};
const codex = JSON.parse(fixture('codex-rate-limits-exhausted'));
output('Codex',parseCodexUsageLimits(codex),['model A','model B']);
codex.rateLimitsByLimitId.codex.credits = {hasCredits:true};
output('Codex (synthetic paid credits)',parseCodexUsageLimits(codex),['model A','model B']);
const claude = JSON.parse(fixture('claude-get-usage'));
output('Claude',parseClaudeUsageLimits(claude),['Opus','Fable']);
claude.rate_limits.limits.find(x=>x.kind==='weekly_scoped').percent=100;
output('Claude (synthetic exhausted scoped limit)',parseClaudeUsageLimits(claude),['Opus','Fable']);
output('Claude (same limit, no matching model)',parseClaudeUsageLimits(claude),['Opus']);
output('Antigravity',parseAntigravityUsageLimits(fixture('antigravity-usage')),['Gemini 3.8 Flash (High)','Claude Sonnet 5.5 (Medium)','GPT-OSS 120B (Medium)','Gemini 4 Argon (High)']);
const {validateModelConfigSchema} = await src('llm-management/services/model-config-schema-validation');
const {buildClaudeSessionConfig} = await src('agent-execution/backends/claude/session/claude-session-config');
const model={config_schema:{properties:{reasoning_effort:{type:'string',enum:['low','high']}}}};
for(const input of [{reasoning_effort:'high'},{reasoning_effort:'bad'},{thinking:'high'},{reasoning_effort:'low',extra:1}]){
 const validation=validateModelConfigSchema(model,input);
 const session=validation.kind==='valid'?buildClaudeSessionConfig({model:'demo',workingDirectory:'.',llmConfig:validation.config}):null;
 console.log(JSON.stringify({input, validation,sessionEffort:session?.effort??null}));
}
