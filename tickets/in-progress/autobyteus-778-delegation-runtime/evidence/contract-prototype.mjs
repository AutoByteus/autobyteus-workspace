// autobyteus-778 design step 2 (DESIGN.md rule 13): validate the `runtime_choice` contract before the rest of the design.
// From the worktree root on Node 22: env -i PATH="$PATH" node --experimental-transform-types <this file>
// No server, clients, credentials, inference or processes. Uses the real settings validator and a real-shaped Claude
// settings schema; zod is the same version (4.3.6) as autobyteus-server-ts, loaded from the main checkout's install.
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
const base = resolve('autobyteus-server-ts');
registerHooks({ resolve(specifier, context, next) {
  const ours = context.parentURL?.includes('/autobyteus-778-delegation-runtime/') && !context.parentURL.includes('node_modules');
  return next(ours && specifier.startsWith('.') && specifier.endsWith('.js') ? specifier.slice(0, -3) + '.ts' : specifier, context);
} });
const { z } = await import('/Users/normy/autobyteus_org/autobyteus-workspace-superrepo/autobyteus-server-ts/node_modules/zod/index.js');
const { validateModelConfigSchema } = await import(base + '/src/llm-management/services/model-config-schema-validation.ts');

// ---- 1. The input contract (one optional delegate_task parameter) --------------------------------------------------
const text = z.string().trim().min(1);
const settings = z.record(z.string(), z.unknown());
const Launch = { runtime: text, model: text, settings: settings.optional() };
const RuntimeChoice = z.strictObject({
  runtime: text.optional(), model: text.optional(), settings: settings.optional(),
  swaps: z.array(z.strictObject({ from: text, ...Launch })).optional(),
  members: z.array(z.strictObject({ name: text, ...Launch })).optional(),
}).superRefine((value, ctx) => {
  if (Boolean(value.runtime) !== Boolean(value.model)) ctx.addIssue({ code: 'custom', message: 'runtime and model go together: give both or neither.' });
  if (value.settings && !value.runtime) ctx.addIssue({ code: 'custom', message: 'settings need a runtime and a model.' });
  if (!value.runtime && !value.swaps?.length && !value.members?.length) ctx.addIssue({ code: 'custom', message: 'runtime_choice names nothing: give runtime and model, swaps or members.' });
});

// ---- 2. Matching: member > swap (on the configured runtime) > whole team > none ----------------------------------
// members: [{ name, configuredRuntime }] ; returns { picks: Map<name, {launch, by}>, errors }
const match = (target, choice) => {
  const errors = [];
  const whole = choice.runtime ? { runtime: choice.runtime, model: choice.model, settings: choice.settings } : null;
  if (target.kind === 'agent') {
    if (choice.swaps?.length || choice.members?.length) errors.push('swaps and members apply only to a team; for an agent give runtime and model.');
    return { picks: new Map(whole ? [[target.name, { launch: whole, by: 'whole' }]] : []), errors };
  }
  const names = new Set(target.members.map((member) => member.name));
  const named = new Map();
  for (const entry of choice.members ?? []) {
    if (!names.has(entry.name)) errors.push(`members: "${entry.name}" is not a member of ${target.name} (members: ${[...names].join(', ')}).`);
    else if (named.has(entry.name)) errors.push(`members: "${entry.name}" is named twice.`);
    else named.set(entry.name, entry);
  }
  const swaps = new Map();
  for (const swap of choice.swaps ?? []) {
    if (swaps.has(swap.from)) errors.push(`swaps: two swaps from ${swap.from}.`);
    else swaps.set(swap.from, swap);
  }
  const picks = new Map();
  const used = new Set();
  for (const member of target.members) {
    const own = named.get(member.name);
    const swap = member.configuredRuntime ? swaps.get(member.configuredRuntime) : undefined;
    if (own) picks.set(member.name, { launch: own, by: 'member' });
    else if (swap) { picks.set(member.name, { launch: swap, by: `swap from ${swap.from}` }); used.add(swap.from); }
    else if (whole) picks.set(member.name, { launch: whole, by: 'whole' });
  }
  for (const from of swaps.keys()) if (!used.has(from)) errors.push(`swaps: no member of ${target.name} is configured on ${from}, so the swap from ${from} applies to nobody.`);
  return { picks, errors };
};

// ---- 3. Strict settings: the real validator, then refuse what it would silently drop -----------------------------
const strictSettings = (model, requested) => {
  const result = validateModelConfigSchema(model, requested ?? null);
  if (result.kind === 'invalid') return { ok: false, detail: result.errors.map((e) => `${e.path}: ${e.message}`).join('; ') };
  if (result.kind === 'schema_unavailable') return { ok: false, detail: 'the model settings could not be checked' };
  const kept = new Set(Object.keys(result.config ?? {}));
  const dropped = Object.keys(requested ?? {}).filter((key) => !kept.has(key));
  if (dropped.length) {
    const offered = Object.keys(model.config_schema?.properties ?? {});
    return { ok: false, detail: `${dropped.join(', ')}: not a setting of ${model.model_identifier} (its settings: ${offered.join(', ') || 'none'}).` };
  }
  return { ok: true, config: result.config };
};

// A Claude model shaped as claude-sdk-model-normalizer builds it (ParameterSchema JSON: enum, default).
const claudeOpus = { model_identifier: 'claude-opus-5-5', config_schema: { type: 'object', required: [], properties: {
  effort: { type: 'string', enum: ['low', 'medium', 'high', 'xhigh', 'max'], default: 'high', description: 'Effort' } } } };
const noSettingsModel = { model_identifier: 'plain-model', config_schema: undefined };

// ---- 4. Cases ------------------------------------------------------------------------------------------------------
const team = { kind: 'team', name: 'software_engineering_team', members: [
  { name: 'solution_designer', configuredRuntime: 'claude_agent_sdk' },
  { name: 'implementation_engineer', configuredRuntime: 'codex_app_server' },
  { name: 'code_reviewer', configuredRuntime: 'claude_agent_sdk' },
  { name: 'api_e2e_engineer', configuredRuntime: null } ] };
const agent = { kind: 'agent', name: 'researcher' };
const show = (label, value) => console.log(JSON.stringify({ case: label, ...value }));
const parse = (label, raw) => {
  const parsed = RuntimeChoice.safeParse(raw);
  if (!parsed.success) show(label, { refused: parsed.error.issues.map((issue) => `${issue.path.join('.') || 'runtime_choice'}: ${issue.message}`) });
  return parsed.success ? parsed.data : null;
};
const run = (label, target, raw) => {
  const choice = parse(label, raw);
  if (!choice) return;
  const { picks, errors } = match(target, choice);
  show(label, errors.length ? { refused: errors } : { picks: Object.fromEntries([...picks].map(([name, pick]) => [name, `${pick.launch.runtime}/${pick.launch.model} (${pick.by})`])) });
};

run('agent choice', agent, { runtime: 'codex_app_server', model: 'gpt-5.5', settings: { reasoning_effort: 'high' } });
run('agent with swaps', agent, { swaps: [{ from: 'claude_agent_sdk', runtime: 'codex_app_server', model: 'gpt-5.5' }] });
run('team whole', team, { runtime: 'codex_app_server', model: 'gpt-5.5' });
run('team swap only', team, { swaps: [{ from: 'claude_agent_sdk', runtime: 'codex_app_server', model: 'gpt-5.5' }] });
run('team all three', team, { runtime: 'autobyteus', model: 'kimi-k3', swaps: [{ from: 'claude_agent_sdk', runtime: 'codex_app_server', model: 'gpt-5.5' }],
  members: [{ name: 'code_reviewer', runtime: 'claude_agent_sdk', model: 'claude-opus-5-5', settings: { effort: 'max' } }] });
run('unknown member', team, { members: [{ name: 'designer', runtime: 'codex_app_server', model: 'gpt-5.5' }] });
run('member twice', team, { members: [{ name: 'code_reviewer', runtime: 'a', model: 'b' }, { name: 'code_reviewer', runtime: 'c', model: 'd' }] });
run('swap matches nobody', team, { swaps: [{ from: 'grok_build', runtime: 'codex_app_server', model: 'gpt-5.5' }] });
run('two swaps same from', team, { swaps: [{ from: 'claude_agent_sdk', runtime: 'a', model: 'b' }, { from: 'claude_agent_sdk', runtime: 'c', model: 'd' }] });
parse('model without runtime', { model: 'gpt-5.5' });
parse('empty choice', {});
parse('unknown field', { runtime: 'a', model: 'b', thinking: 'high' });
parse('member without model', { members: [{ name: 'code_reviewer', runtime: 'codex_app_server' }] });
show('settings valid', strictSettings(claudeOpus, { effort: 'max' }));
show('settings omitted (model defaults)', strictSettings(claudeOpus, undefined));
show('settings bad value', strictSettings(claudeOpus, { effort: 'ultra' }));
show('settings unknown key (validator alone would drop it)', strictSettings(claudeOpus, { effort: 'high', thinking: true }));
show('validator alone on unknown key', validateModelConfigSchema(claudeOpus, { effort: 'high', thinking: true }));
show('settings for a model without settings', strictSettings(noSettingsModel, { effort: 'high' }));
// The settings view a delegating agent reads (REQ-006): derived from the same schema the check uses.
show('settings view', { settings: Object.entries(claudeOpus.config_schema.properties).map(([name, s]) => ({ name, type: s.type, values: s.enum, default: s.default })) });
