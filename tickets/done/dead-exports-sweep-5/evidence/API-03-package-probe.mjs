// Case: API-03, API-04, API-05
// Command: ./run-probe.sh probe.mjs github|live|folders   (head and base side by side, outputs compared after line 1)
// Commit: 272d0f9ca7 (built dist); base = f32d3d37a1 src compiled into a copy of dist, bind-mounted over dist
// Environment: Linux aarch64, Node v22.23.5, uid 0, env -i with scratch HOME and TMPDIR under /var/tmp/api159
// Date: 2026-12-29T23:10Z (file written)
// autobyteus-159 API-03/04/05: agent packages on the built server, through GraphQL, with every file of the data folder.
// Usage: env -i HOME=<scratch> ... node probe.mjs <head|base> <github|live|folders>   (base: the base dist bind-mounted)
// Head and base outputs are normalized so that they can be compared line by line.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const [side, part] = process.argv.slice(2);
const W = '/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-5';
const S = `${W}/autobyteus-server-ts`;
const boot = await import(`${W}/test-support/live-e2e/test-runtime-bootstrap.mjs`);

const root = `${S}/tests/.tmp/api159-probe-${side}-${part}`;
const data = `${root}/data`;
const fixtures = `${root}/fixtures`;
fs.rmSync(root, { recursive: true, force: true });
fs.mkdirSync(fixtures, { recursive: true });

const normalize = (text) => text
  .replace(/api159-probe-(head|base)-/g, 'api159-probe-X-')
  .replace(/127\.0\.0\.1:\d+/g, '127.0.0.1:PORT')
  .replace(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z/g, 'TIMESTAMP')
  .replace(/\b\d{8}T\d{6}Z(-\d+)?/g, 'BACKUPTIME')
  .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, 'UUID')
  .replace(/(-UUID-)[A-Za-z0-9]{6}\b/g, '$1RANDOM');
const emit = (label, value) => console.log(normalize(JSON.stringify({ label, value })));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const write = (file, content) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content); };
const md = (name, body = 'Do things.') => `---\nname: ${name}\ndescription: ${name} description\n---\n\n${body}\n`;
const agent = (dir, name, body, config = { toolNames: [] }) => { write(`${dir}/agent.md`, md(name, body)); write(`${dir}/agent-config.json`, JSON.stringify(config)); };
const team = (dir, name, member) => {
  write(`${dir}/team.md`, md(name));
  write(`${dir}/team-config.json`, JSON.stringify({ coordinatorMemberName: 'lead', members: [{ memberName: 'lead', ref: member, refScope: 'team_local' }], handoffs: [], avatarUrl: null, defaultLaunchConfig: null }));
  agent(`${dir}/agents/${member}`, `${name} Lead`);
};
const skill = (dir, name, body) => write(`${dir}/SKILL.md`, `---\nname: ${name}\ndescription: ${name} description\n---\n\n${body}\n`);

/** Every file the node keeps in its data folder, apart from its database, logs and the built-in skills it seeds. */
const dataTree = () => {
  const out = {};
  const skip = /^(db|logs|temp_workspace|built-in|server-data)$|\.(db|sqlite)(-wal|-shm|-journal)?$|\.log$/;
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (skip.test(entry.name)) continue;
      const full = `${dir}/${entry.name}`;
      const relative = path.relative(data, full);
      if (entry.isDirectory()) { if (!fs.readdirSync(full).length) out[`${relative}/`] = 'empty'; else walk(full); continue; }
      const bytes = fs.readFileSync(full);
      out[relative] = /\.(md|json|env|txt)$/.test(entry.name) && bytes.length < 20000
        ? bytes.toString('utf8') : crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 12);
    }
  };
  walk(data);
  return out;
};

let server; let url; let selections;
const gql = async (query, variables = {}) => {
  const response = await fetch(`${url}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) });
  const payload = await response.json();
  return payload.errors?.length
    ? { errors: payload.errors.map((e) => ({ message: e.message, code: e.extensions?.code ?? null })) }
    : { data: payload.data };
};
const buildSelections = async () => {
  const { data: schema } = await gql(`{ __schema { types { name kind fields { name args { name } type { kind name ofType { kind name ofType { kind name ofType { kind name } } } } } } } }`);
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
  return { agentDefinitions: select('AgentDefinition', 0), agentTeamDefinitions: select('AgentTeamDefinition', 0), agentPackages: select('AgentPackage', 0), problems: select('DefinitionProblem', 0) };
};
const start = async (environment) => {
  server = await boot.startBuiltTestServer({ runtimeRoot: data, ...(environment ? { environment } : {}) });
  url = `http://${server.host}:${server.port}`;
  selections = await buildSelections();
};
const ours = (value) => /api159|p159/i.test(JSON.stringify(value));
const listed = async (name) => {
  const result = await gql(`{ ${name} ${selections[name]} }`);
  return result.errors ? result : result.data[name].filter(ours).sort((a, b) => String(a.id ?? a.packageId).localeCompare(String(b.id ?? b.packageId)));
};
const problems = async () => {
  const out = {};
  for (const kind of ['AGENT', 'AGENT_TEAM']) {
    const result = await gql(`{ definitionProblems(kind: ${kind}) ${selections.problems} }`);
    out[kind] = result.errors ? result : result.data.definitionProblems.filter(ours);
  }
  return out;
};
const step = async (label, action) => {
  const result = action ? await action() : undefined;
  await sleep(2000);
  if (result !== undefined) emit(`${label} :: result`, result.errors ? result : 'ok');
  emit(`${label} :: packages`, await listed('agentPackages'));
  emit(`${label} :: agents`, await listed('agentDefinitions'));
  emit(`${label} :: teams`, await listed('agentTeamDefinitions'));
  emit(`${label} :: problems`, await problems());
  emit(`${label} :: disk`, dataTree());
};
const importPackage = (sourceKind, source) => gql('mutation($input: ImportAgentPackageInput!) { importAgentPackage(input: $input) { packageId } }', { input: { sourceKind, source } });
const packageIdOf = async (sourceKind) => (await gql('{ agentPackages { packageId sourceKind source } }')).data.agentPackages.find((p) => p.sourceKind === sourceKind)?.packageId;
const packageMutation = async (name, sourceKind) => gql(`mutation($packageId: String!) { ${name}(packageId: $packageId) { packageId } }`, { packageId: await packageIdOf(sourceKind) });

const dist = (file) => fs.readFileSync(`${S}/dist/${file}`, 'utf8');
emit('which code', { hasRemovedExport: dist('agent-packages/installers/github-agent-package-installer.js').includes('buildTarExtractionCommandSpecs') });

const REPO = 'p159-owner/p159-package';
const sha = (letter) => letter.repeat(40);

try {
  if (part === 'github') {
    const rev = (name) => `${fixtures}/${name}`;
    const base = (dir, body) => {
      agent(`${dir}/agents/p159-alpha`, 'P159 Alpha', body);
      team(`${dir}/agent-teams/p159-squad`, 'P159 Squad', 'p159-lead');
      skill(`${dir}/agents/p159-alpha/skills/p159-skill`, 'p159-skill', body);
    };
    base(rev('A'), 'Revision A.');
    base(rev('B'), 'Revision B.');
    agent(`${rev('B')}/agents/p159-beta`, 'P159 Beta', 'Added in B.');
    fs.cpSync(rev('B'), rev('C'), { recursive: true });
    skill(`${rev('C')}/agents/p159-alpha/skills/p159-taken`, 'p159-taken', 'A name the user already has.');
    write(`${rev('E')}/README.md`, 'Not an agent package.\n');
    skill(`${data}/skills/p159-taken`, 'p159-taken', 'The user already has this skill.');

    const stateFile = `${root}/gh.json`;
    const state = {
      log: `${root}/gh-requests.log`,
      repos: {
        [REPO]: { head: sha('a'), revisions: { [sha('a')]: rev('A'), [sha('b')]: rev('B'), [sha('c')]: rev('C'), [sha('d')]: 'BROKEN', [sha('e')]: rev('E') } },
        'p159-owner/p159-empty': { head: sha('e'), revisions: { [sha('e')]: rev('E') } },
        'p159-owner/p159-clash': { head: sha('c'), revisions: { [sha('c')]: rev('C') } },
      },
    };
    const save = () => fs.writeFileSync(stateFile, JSON.stringify(state));
    const moveHead = (letter) => { state.repos[REPO].head = sha(letter); save(); };
    save();
    await start({ NODE_OPTIONS: `--import /var/tmp/api159/scripts/gh-stub.mjs`, API159_GH_STATE: stateFile });
    const installDirName = () => fs.readdirSync(`${data}/agent-packages/github`).find((n) => n.includes('p159-package'));

    await step('G0 start', null);
    await step('G1 import revision A', () => importPackage('GITHUB_REPOSITORY', `https://github.com/${REPO}`));
    await step('G2 check with nothing new', () => gql('mutation { checkAgentPackageUpdates { packageId } }'));
    await step('G3 the user edits installed files', () => {
      const dir = `${data}/agent-packages/github/${installDirName()}`;
      write(`${dir}/agents/p159-alpha/agent-config.json`, JSON.stringify({ toolNames: [], defaultLaunchConfig: { runtimeKind: 'autobyteus', llmModelIdentifier: 'p159-model', llmConfig: null } }));
      write(`${dir}/agents/p159-alpha/agent.md`, md('P159 Alpha', 'Edited by the user.'));
      write(`${dir}/p159-notes.txt`, 'user notes\n');
    });
    moveHead('b');
    await step('G4 check, revision B is there', () => gql('mutation { checkAgentPackageUpdates { packageId } }'));
    await step('G5 update to B', () => packageMutation('updateAgentPackage', 'GITHUB_REPOSITORY'));
    moveHead('c');
    await step('G6 update to C, which adds a skill name the user has', () => packageMutation('updateAgentPackage', 'GITHUB_REPOSITORY'));
    moveHead('d');
    await step('G7 update to D, a broken download', () => packageMutation('updateAgentPackage', 'GITHUB_REPOSITORY'));
    moveHead('e');
    await step('G8 update to E, not an agent package', () => packageMutation('updateAgentPackage', 'GITHUB_REPOSITORY'));
    moveHead('b');
    await step('G9 check, back at B', () => gql('mutation { checkAgentPackageUpdates { packageId } }'));
    await step('G10 remove', () => packageMutation('removeAgentPackage', 'GITHUB_REPOSITORY'));
    await step('G11 import a repository that is not a package', () => importPackage('GITHUB_REPOSITORY', 'https://github.com/p159-owner/p159-empty'));
    await step('G12 import a package with a taken skill name', () => importPackage('GITHUB_REPOSITORY', 'https://github.com/p159-owner/p159-clash'));
    emit('GitHub requests', fs.readFileSync(state.log, 'utf8').trim().split('\n'));
  } else if (part === 'live') {
    await start();
    await step('L0 start', null);
    const source = 'https://github.com/AutoByteus/autobyteus-agents';
    const summary = async () => {
      const all = (await gql(`{ agentPackages ${selections.agentPackages} }`)).data.agentPackages;
      const mine = all.find((p) => p.sourceKind === 'GITHUB_REPOSITORY');
      if (!mine) return { package: null, installed: fs.existsSync(`${data}/agent-packages/github`) ? fs.readdirSync(`${data}/agent-packages/github`) : [] };
      let files = 0; const hash = crypto.createHash('sha256');
      const walk = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) { const f = `${dir}/${e.name}`; if (e.isDirectory()) walk(f); else if (e.isSymbolicLink()) { files += 1; hash.update(`${path.relative(mine.path, f)} -> ${fs.readlinkSync(f)}`); } else { files += 1; hash.update(path.relative(mine.path, f)); hash.update(fs.readFileSync(f)); } } };
      walk(mine.path);
      const staging = `${data}/agent-packages/.staging`;
      return { package: mine, files, contentHash: hash.digest('hex').slice(0, 16), stagingLeft: fs.existsSync(staging) ? fs.readdirSync(staging) : [] };
    };
    emit('L1 import :: result', await importPackage('GITHUB_REPOSITORY', source).then((r) => (r.errors ? r : 'ok')));
    emit('L1 import :: summary', await summary());
    emit('L2 check :: result', await gql('mutation { checkAgentPackageUpdates { packageId } }').then((r) => (r.errors ? r : 'ok')));
    emit('L2 check :: summary', await summary());
    emit('L3 remove :: result', await packageMutation('removeAgentPackage', 'GITHUB_REPOSITORY').then((r) => (r.errors ? r : 'ok')));
    emit('L3 remove :: summary', await summary());
  } else {
    const one = `${fixtures}/p159-one`; const two = `${fixtures}/p159-two`;
    for (const [dir, label] of [[one, 'One'], [two, 'Two']]) {
      agent(`${dir}/agents/p159-shared`, `P159 Shared from ${label}`, `${label}.`);
      agent(`${dir}/agents/p159-only-${label.toLowerCase()}`, `P159 Only ${label}`, `${label}.`);
      agent(`${dir}/agents/_p159-template`, `P159 Template ${label}`, 'A template.');
      team(`${dir}/agent-teams/p159-team-${label.toLowerCase()}`, `P159 Team ${label}`, 'p159-lead');
      team(`${dir}/agent-teams/_p159-template-team`, `P159 Template Team ${label}`, 'p159-lead');
    }
    await start();
    await step('F0 start', null);
    await step('F1 import one', () => importPackage('LOCAL_PATH', one));
    await step('F2 import two, which shares an agent id', () => importPackage('LOCAL_PATH', two));
    await step('F3 add a template folder and a plain folder while running', async () => {
      agent(`${two}/agents/_p159-later-template`, 'P159 Later Template', 'x');
      agent(`${two}/agents/p159-later`, 'P159 Later', 'x');
      await sleep(3000);
    });
    await step('F4 rename the template folder to a plain name', async () => { fs.renameSync(`${two}/agents/_p159-later-template`, `${two}/agents/p159-was-template`); await sleep(3000); });
    await step('F5 reload all', () => gql('mutation { reloadAgentPackageDefinitions }'));
    const removeByPath = async (dir) => {
      const all = (await gql('{ agentPackages { packageId path } }')).data.agentPackages;
      return gql('mutation($packageId: String!) { removeAgentPackage(packageId: $packageId) { packageId } }', { packageId: all.find((p) => p.path === dir).packageId });
    };
    await step('F6 remove one', () => removeByPath(one));
    await step('F7 remove two', () => removeByPath(two));
  }
  emit('server log: errors and warnings', (server.output?.() ?? '').split('\n').filter((l) => /\b(WARN|ERROR)\b|"level":(40|50|60)|Unhandled/.test(l)).map((l) => l.slice(0, 200)).filter(ours).slice(0, 30));
  emit('done', true);
} catch (error) {
  emit('PROBE FAILED', String(error?.stack ?? error).slice(0, 1500));
} finally {
  await server?.stop();
  fs.rmSync(root, { recursive: true, force: true });
}
