// API-03-probe.mjs: the script this ticket's API/E2E run used (commit c40c68caa1, 2026-12-29). Paths are those of this worktree and of /var/tmp/api152.
// API-03/04/05: the built server, a registered local package, files changed on disk, Org saves through GraphQL.
// Usage: env -i HOME=<scratch> ... node probe.mjs <head|base>   (base runs with the base dist bind-mounted over dist/)
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const side = process.argv[2];
const part = process.argv[3];
const W = '/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-4';
const S = `${W}/autobyteus-server-ts`;
const boot = await import(`${W}/test-support/live-e2e/test-runtime-bootstrap.mjs`);
const { default: WebSocket } = await import(`${S}/node_modules/ws/wrapper.mjs`);

const root = `${S}/tests/.tmp/api152-probe-${side}-${part}`;
const data = `${root}/data`;
const pkg = `${root}/pkg`;
fs.rmSync(root, { recursive: true, force: true });

const normalize = (text) => text
  .replace(/api152-probe-(head|base)-[AB]/g, 'api152-probe-X')
  .replace(/127\.0\.0\.1:\d+/g, '127.0.0.1:PORT')
  .replace(/\.stage\.\d+\.[0-9a-f-]{36}/g, '.stage.PID.UUID')
  .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, 'UUID')
  .replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z/g, 'TIMESTAMP');
const emit = (label, value) => console.log(normalize(JSON.stringify({ label, value })));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const write = (file, content) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content); };
const md = (name, body = 'Do things.') => `---\nname: ${name}\ndescription: ${name} description\n---\n\n${body}\n`;
const agent = (dir, name, body) => { write(`${dir}/agent.md`, md(name, body)); write(`${dir}/agent-config.json`, '{"toolNames":[]}'); };
const orgConfig = (extra = {}, firstName = 'solo') => JSON.stringify({
  members: [
    { memberName: firstName, ref: 'alpha', refType: 'agent', refScope: 'shared' },
    { memberName: 'group', ref: 'squad', refType: 'agent_team', refScope: 'shared' },
    { memberName: 'insider', ref: 'agent-org-owned-agent:acme:insider', refType: 'agent', refScope: 'org_local' },
    { memberName: 'crew', ref: 'agent-org-owned-team:acme:crew', refType: 'agent_team', refScope: 'org_local' },
  ], handoffs: [], avatarUrl: null, defaultLaunchConfig: null, ...extra,
});
const team = (dir, name) => {
  write(`${dir}/team.md`, md(name));
  write(`${dir}/team-config.json`, JSON.stringify({
    coordinatorMemberName: 'lead', members: [{ memberName: 'lead', ref: 'lead', refScope: 'team_local' }],
    handoffs: [], avatarUrl: null, defaultLaunchConfig: null,
  }));
  agent(`${dir}/agents/lead`, `${name} Lead`);
};
const png = (tail) => Buffer.concat([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64'), Buffer.from(tail)]);

agent(`${pkg}/agents/alpha`, 'P152 Alpha');
write(`${pkg}/agent-teams/squad/team.md`, md('P152 Squad'));
write(`${pkg}/agent-teams/squad/team-config.json`, JSON.stringify({
  coordinatorMemberName: 'lead', members: [{ memberName: 'lead', ref: 'lead', refScope: 'team_local' }],
  handoffs: [], avatarUrl: null, defaultLaunchConfig: null,
}));
agent(`${pkg}/agent-teams/squad/agents/lead`, 'P152 Lead');
const orgDir = `${pkg}/agent-orgs/acme`;
write(`${orgDir}/org.md`, md('P152 Acme', 'Run the org.'));
write(`${orgDir}/org-config.json`, orgConfig());
agent(`${orgDir}/agents/insider`, 'P152 Insider');
team(`${orgDir}/agent-teams/crew`, 'P152 Crew');
for (const dir of [`${pkg}/agents/alpha`, `${pkg}/agent-teams/squad`, orgDir, `${orgDir}/agents/insider`]) fs.writeFileSync(`${dir}/avatar.png`, png(path.basename(dir)));

let server; let socket; let url; const frames = []; let cursor = 0; let selections; let kinds;

const gql = async (query, variables = {}) => {
  const response = await fetch(`${url}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) });
  const payload = await response.json();
  return payload.errors?.length
    ? { errors: payload.errors.map((e) => ({ message: e.message, code: e.extensions?.code ?? null })) }
    : { data: payload.data };
};

const buildSelections = async () => {
  const { data: schema } = await gql(`{ __schema { types { name kind enumValues { name } fields { name args { name } type { kind name ofType { kind name ofType { kind name ofType { kind name } } } } } } } }`);
  const types = new Map(schema.__schema.types.map((type) => [type.name, type]));
  const named = (type) => (type.name ? type : named(type.ofType));
  const select = (typeName, depth) => {
    const parts = [];
    for (const field of types.get(typeName).fields) {
      if (field.args.length) continue;
      const inner = named(field.type);
      if (inner.kind === 'SCALAR' || inner.kind === 'ENUM') parts.push(field.name);
      else if (inner.kind === 'OBJECT' && depth < 3) parts.push(`${field.name} ${select(inner.name, depth + 1)}`);
    }
    return `{ ${parts.join(' ')} }`;
  };
  kinds = types.get('DefinitionKind').enumValues.map((v) => v.name);
  return {
    agentDefinitions: select('AgentDefinition', 0), agentTeamDefinitions: select('AgentTeamDefinition', 0),
    agentOrgDefinitions: select('AgentOrgDefinition', 0), agentPackages: select('AgentPackage', 0),
    problems: select('DefinitionProblem', 0), catalog: select('DefinitionEndpointCatalog', 0),
  };
};

const hashTree = (dir) => {
  if (!fs.existsSync(dir)) return 'absent';
  const out = {};
  const walk = (current) => {
    const entries = fs.readdirSync(current, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    if (!entries.length) out[`${path.relative(dir, current)}/`] = 'empty';
    for (const entry of entries) {
      const full = `${current}/${entry.name}`;
      if (entry.isDirectory()) walk(full);
      else out[path.relative(dir, full)] = crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex').slice(0, 12);
    }
  };
  walk(dir);
  return out;
};

const ours = (entry) => /P152|alpha|squad|acme|beta|insider|crew|created/i.test(`${entry.id} ${entry.name ?? ''}`);
const picture = async (avatarUrl) => {
  const response = await fetch(new URL(avatarUrl, url));
  const bytes = Buffer.from(await response.arrayBuffer());
  return { status: response.status, type: response.headers.get('content-type'), sha: crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 12) };
};
const snapshot = async () => {
  const out = {};
  for (const name of ['agentDefinitions', 'agentTeamDefinitions', 'agentOrgDefinitions']) {
    const result = await gql(`{ ${name} ${selections[name]} }`);
    out[name] = result.errors ? result : result.data[name].filter(ours).sort((a, b) => a.id.localeCompare(b.id));
    if (!result.errors) for (const entry of out[name]) if (entry.avatarUrl) entry.picture = await picture(entry.avatarUrl);
  }
  for (const [key, query, id, selection] of [
    ['ownedAgent', 'agentDefinition', 'agent-org-owned-agent:acme:insider', selections.agentDefinitions],
    ['ownedTeam', 'agentTeamDefinition', 'agent-org-owned-team:acme:crew', selections.agentTeamDefinitions],
    ['ownedTeamLead', 'agentDefinition', 'team-local-agent:agent-org-owned-team%3Aacme%3Acrew:lead', selections.agentDefinitions],
  ]) {
    const owned = await gql(`query($id: String!) { ${query}(id: $id) ${selection} }`, { id });
    out[key] = owned.errors ? owned : owned.data[query];
  }
  const catalog = await gql(`{ agentOrgEndpointCatalog(id: "acme") ${selections.catalog} }`);
  out.acmeCatalog = catalog.errors ? catalog : catalog.data.agentOrgEndpointCatalog;
  for (const kind of kinds) {
    const result = await gql(`{ definitionProblems(kind: ${kind}) ${selections.problems} }`);
    out[`problems_${kind}`] = result.errors ? result : result.data.definitionProblems;
  }
  const packages = await gql(`{ agentPackages ${selections.agentPackages} }`);
  out.agentPackages = packages.errors ? packages : packages.data.agentPackages.filter((p) => JSON.stringify(p).includes('api152-probe'));
  return out;
};
const announced = () => {
  const fresh = frames.slice(cursor); cursor = frames.length;
  return { types: [...new Set(fresh.map((f) => f.type))].sort(), lists: [...new Set(fresh.flatMap((f) => f.changedLists ?? []))].sort() };
};
const step = async (label, action, wait = 2500) => {
  const result = action ? await action() : undefined;
  await sleep(wait);
  emit(`${label} :: announced`, announced());
  if (result !== undefined) emit(`${label} :: result`, result);
  emit(`${label} :: state`, await snapshot());
};

const start = async () => {
  server = await boot.startBuiltTestServer({ runtimeRoot: data });
  url = `http://${server.host}:${server.port}`;
  socket = new WebSocket(`ws://${server.host}:${server.port}/ws/agent-package-definitions`);
  socket.on('message', (raw) => frames.push(JSON.parse(raw.toString())));
  await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });
  selections ??= await buildSelections();
};
const stop = async () => { socket.close(); await server.stop(); };

const dist = (file) => fs.readFileSync(`${S}/dist/${file}`, 'utf8');
emit('which code', {
  hasRemovedExport: dist('agent-org-definition/utils/agent-org-owned-definition-id.js').includes('isAgentOrgOwnedAgentDefinitionId'),
});

const replaceOrgMd = (content) => () => write(`${orgDir}/org.md`, content);
const replaceConfig = (content) => () => write(`${orgDir}/org-config.json`, content);
const goodMd = md('P152 Acme renamed', 'Run the org.');
try {
  await start();
  await step('S0 start', null);
  await step('S1 import the package', () => gql(`mutation($input: ImportAgentPackageInput!) { importAgentPackage(input: $input) { packageId } }`, { input: { sourceKind: 'LOCAL_PATH', source: pkg } }));
  if (part === 'A') {
  await step('S2 edit an agent', () => write(`${pkg}/agents/alpha/agent.md`, md('P152 Alpha', 'Do NEW things.')));
  await step('S2b edit an Org-owned agent', () => write(`${orgDir}/agents/insider/agent.md`, md('P152 Insider', 'Insider NEW.')));
  await step('S2c edit an Org-owned team member', () => write(`${orgDir}/agent-teams/crew/agents/lead/agent.md`, md('P152 Crew Lead', 'Crew NEW.')));
  await step('S2d change pictures', () => { fs.writeFileSync(`${pkg}/agents/alpha/avatar.png`, png('alpha2')); fs.writeFileSync(`${orgDir}/avatar.png`, png('acme2')); });
  await step('S3 add an agent', () => agent(`${pkg}/agents/beta`, 'P152 Beta'));
  await step('S4 remove the agent', () => fs.rmSync(`${pkg}/agents/beta`, { recursive: true }));
  await step('S5 rename the org in org.md', replaceOrgMd(goodMd));
  await step('S6 move the package folder away', () => fs.renameSync(pkg, `${pkg}.away`), 3500);
  await step('S7 move it back', () => fs.renameSync(`${pkg}.away`, pkg), 3500);
  await step('S8 edit after the return', () => write(`${pkg}/agents/alpha/agent.md`, md('P152 Alpha', 'Do things AFTER the return.')));
  await step('S9 add a team member folder', () => agent(`${pkg}/agent-teams/squad/agents/second`, 'P152 Second'));
  await step('S10 manual reload', () => gql('mutation { reloadAgentPackageDefinitions }'));

  const removePackage = async () => {
    const all = await gql(`{ agentPackages ${selections.agentPackages} }`);
    const mine = all.data.agentPackages.find((p) => p.sourceKind === 'LOCAL_PATH');
    return gql('mutation($packageId: String!) { removeAgentPackage(packageId: $packageId) { packageId } }', { packageId: mine.packageId });
  };
  await step('S11 remove the package', removePackage);
  await step('S12 edit in the removed package', () => write(`${pkg}/agents/alpha/agent.md`, md('P152 Alpha', 'Not watched any more.')));
  await stop();
  } else {
  await step('B1 org.md without frontmatter', replaceOrgMd('just text\n'));
  await step('B2 org.md not closed', replaceOrgMd('---\nname: P152 Acme\n\nRun.\n'));
  await step('B3 org.md without name', replaceOrgMd('---\ndescription: d\n---\n\nRun.\n'));
  const createInput = (name, memberName = 'solo') => ({ input: { name, description: 'd', instructions: 'Run.', members: [{ memberName, ref: 'alpha', refType: 'AGENT', refScope: 'SHARED' }], handoffs: [] } });
  const create = (name, memberName) => gql(`mutation($input: CreateAgentOrgDefinitionInput!) { createAgentOrgDefinition(input: $input) ${selections.agentOrgDefinitions} }`, createInput(name, memberName));
  const update = async (id, patch) => {
    const current = await gql(`query($id: String!) { agentOrgDefinition(id: $id) ${selections.agentOrgDefinitions} }`, { id });
    const expectedRevision = current.data?.agentOrgDefinition?.revision ?? 'none';
    const before = { data: hashTree(`${data}/agent-orgs/${id}`), pkg: hashTree(`${pkg}/agent-orgs/${id}`) };
    const result = await gql(`mutation($input: UpdateAgentOrgDefinitionInput!) { updateAgentOrgDefinition(input: $input) ${selections.agentOrgDefinitions} }`, { input: { id, expectedRevision, ...patch } });
    const after = { data: hashTree(`${data}/agent-orgs/${id}`), pkg: hashTree(`${pkg}/agent-orgs/${id}`) };
    return { result, orgFilesUnchanged: JSON.stringify(before) === JSON.stringify(after) };
  };
  await step('U1 save the package org while its org.md is broken', () => update('acme', { description: 'saved from the app' }));
  await step('B4 org.md fixed, config with an unknown key', async () => { replaceOrgMd(goodMd)(); replaceConfig(orgConfig({ extra: 1 }))(); });
  await step('B5 padded member name in config', replaceConfig(orgConfig({}, ' solo ')));
  await step('B6 config is not JSON', replaceConfig('{'));
  await step('U2 save the package org while its config is broken', () => update('acme', { description: 'saved from the app' }));
  await step('B7 both fixed again', replaceConfig(orgConfig()));

  const orgsFolder = () => ({ entries: fs.existsSync(`${data}/agent-orgs`) ? fs.readdirSync(`${data}/agent-orgs`).sort() : [] });
  await step('C1 create a valid org (control)', () => create('P152 Created'));
  const listed = await gql('{ agentOrgDefinitions { id name } }');
  const createdId = listed.data.agentOrgDefinitions.find((o) => o.name === 'P152 Created')?.id;
  emit('created id', { createdId, ...orgsFolder() });
  await step('C2 create with a blank name', async () => ({ ...(await create('   ')), folder: orgsFolder() }));
  await step('C3 create with a padded member name', async () => ({ ...(await create('P152 Created padded', ' solo ')), folder: orgsFolder() }));
  const createWith = (input) => gql(`mutation($input: CreateAgentOrgDefinitionInput!) { createAgentOrgDefinition(input: $input) ${selections.agentOrgDefinitions} }`, { input: { description: 'd', instructions: 'Run.', handoffs: [], members: [{ memberName: 'solo', ref: 'alpha', refType: 'AGENT', refScope: 'SHARED' }], ...input } });
  await step('C3b create with a padded ref', async () => ({ ...(await createWith({ name: 'P152 Created ref', members: [{ memberName: 'solo', ref: ' alpha ', refType: 'AGENT', refScope: 'SHARED' }] })), folder: orgsFolder() }));
  await step('C3c create with a padded launch setting', async () => ({ ...(await createWith({ name: 'P152 Created launch', defaultLaunchConfig: { runtimeKind: ' autobyteus ', llmModelIdentifier: ' padded ' } })), folder: orgsFolder() }));
  await step('C4 update to a blank name', async () => ({ ...(await update(createdId, { name: '   ' })), folder: orgsFolder() }));
  await step('C5 update to a padded member name', async () => ({ ...(await update(createdId, { members: [{ memberName: ' solo ', ref: 'alpha', refType: 'AGENT', refScope: 'SHARED' }] })), folder: orgsFolder() }));
  await step('C6 valid update (control)', () => update(createdId, { description: 'changed' }));
  await step('C7 break the created org on disk, then save it', async () => { write(`${data}/agent-orgs/${createdId}/org.md`, 'just text\n'); await sleep(2500); return update(createdId, { description: 'again' }); });
  await stop();
  await start(); frames.length = 0; cursor = 0;
  await step('R1 restart with the created org broken (no last good)', null);
  await step('C8 delete the created org', () => gql('mutation($id: String!) { deleteAgentOrgDefinition(id: $id) }', { id: createdId }));
  emit('org folders at the end', { data: hashTree(`${data}/agent-orgs`), pkg: hashTree(`${pkg}/agent-orgs`) });
  await stop();
  }
  emit('server log warnings', [...new Set(server.output().split('\n').filter((l) => /AGENT_PACKAGE_DEFINITION|AGENT_PACKAGE_FOLDER|AGENT_ORG/.test(l)).map((l) => l.replace(/^.*?(AGENT_)/, '$1').slice(0, 200)))].sort());
  emit('done', { ok: true });
} catch (error) {
  emit('PROBE FAILED', { message: String(error?.message ?? error), stack: String(error?.stack).split('\n').slice(0, 5), log: server?.output().slice(-2000) });
  try { await stop(); } catch { /* already stopped */ }
  process.exitCode = 1;
}
