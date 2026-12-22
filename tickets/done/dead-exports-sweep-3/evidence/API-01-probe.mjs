// API-01 | c7bf5cc295 | 2026-12-22 | script as run (from /tmp/api150, with its own paths); run by API-01-run.sh; results in API-01-results.log
// autobyteus-150 API-01: one user journey over GraphQL against the built server; run on the candidate and on a base build, then compared.
// Usage: node probe.mjs <label> <out.json>
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const WT = '/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-3';
const S = `${WT}/autobyteus-server-ts`;
const { testRuntimeRoot, startBuiltTestServer, removeOwnedTestRuntime } = await import(`${WT}/test-support/live-e2e/test-runtime-bootstrap.mjs`);
const { buildAgentOrgOwnedDefinitionId } = await import(`${S}/dist/agent-org-definition/utils/agent-org-owned-definition-id.js`);
const { buildTeamLocalAgentDefinitionId } = await import(`${S}/dist/agent-team-definition/utils/team-local-definition-id.js`);

const [label, outFile] = process.argv.slice(2);
const SCRATCH = '/tmp/api150';
const HOME = `${SCRATCH}/home`;
const data = path.join(testRuntimeRoot, 'api150-run'); // same path for both builds, so outputs compare exactly
const out = { label, build: {}, cases: {} };
const serviceJs = fs.readFileSync(`${S}/dist/skills/services/skill-service.js`, 'utf8');
out.build = { hasInspectGitHubSkillSource: serviceJs.includes('inspectGitHubSkillSource'), hasGetDisabledSkills: serviceJs.includes('getDisabledSkills') };

const rm = (p) => fs.rmSync(p, { recursive: true, force: true });
const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (f) => createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 16);
rm(data); rm(HOME); rm(`${SCRATCH}/upstream`); rm(`${SCRATCH}/app-package`); rm(`${SCRATCH}/local-sources`);
fs.mkdirSync(HOME, { recursive: true });

// ---- definition fixtures (the on-disk layout the product reads) ----
const md = (name, body, role) => `---\nname: ${name}\ndescription: API150 fixture\ncategory: testing\n${role ? 'role: Tester\n' : ''}---\n\n${body}\n`;
const agentAt = (dir, name) => { write(`${dir}/agent.md`, md(name, `${name} instructions`, true)); write(`${dir}/agent-config.json`, JSON.stringify({ toolNames: [], skillNames: [] })); };
const teamConfig = (members, lead) => JSON.stringify({ coordinatorMemberName: lead, members, handoffs: [], avatarUrl: null, defaultLaunchConfig: null }, null, 2);
agentAt(`${data}/agents/api150-shared`, 'api150-shared');
agentAt(`${data}/agents/api150-doomed`, 'api150-doomed');
const teamDir = `${data}/agent-teams/api150-team`;
const teamMdText = md('api150-team', 'Team instructions');
write(`${teamDir}/team.md`, teamMdText);
write(`${teamDir}/team-config.json`, teamConfig([{ memberName: 'planner', ref: 'planner', refScope: 'team_local' }], 'planner'));
agentAt(`${teamDir}/agents/planner`, 'planner');
const orgAgentId = buildAgentOrgOwnedDefinitionId('agent', 'api150-org', 'guide');
const orgTeamId = buildAgentOrgOwnedDefinitionId('agent_team', 'api150-org', 'squad');
const orgWorkerId = buildTeamLocalAgentDefinitionId(orgTeamId, 'worker');
const orgDir = `${data}/agent-orgs/api150-org`;
write(`${orgDir}/org.md`, md('api150-org', 'Org instructions'));
write(`${orgDir}/org-config.json`, JSON.stringify({ members: [{ memberName: 'guide', ref: orgAgentId, refType: 'agent', refScope: 'org_local' }, { memberName: 'group', ref: orgTeamId, refType: 'agent_team', refScope: 'org_local' }], handoffs: [{ from: '/guide', to: '/group', rules: ['Delegate to the owned Team.'] }], avatarUrl: null, defaultLaunchConfig: null }));
agentAt(`${orgDir}/agents/guide`, 'guide');
write(`${orgDir}/agent-teams/squad/team.md`, md('squad', 'Org Team instructions'));
write(`${orgDir}/agent-teams/squad/team-config.json`, teamConfig([{ memberName: 'worker', ref: 'worker', refScope: 'team_local' }], 'worker'));
agentAt(`${orgDir}/agent-teams/squad/agents/worker`, 'worker');
fs.cpSync(`${WT}/applications/brief-studio/dist/importable-package`, `${SCRATCH}/app-package`, { recursive: true });
// runtime-default copies (a user's own ~/.codex and ~/.claude skills): a source with the same name takes precedence, with a notice
const skillMd = (name, body) => `---\nname: ${name}\ndescription: API150 fixture\n---\n${body}\n`;
write(`${HOME}/.codex/skills/api150-reader/SKILL.md`, skillMd('api150-reader', 'runtime default'));
write(`${HOME}/.claude/skills/api150-default-only/SKILL.md`, skillMd('api150-default-only', 'runtime default'));

// ---- controlled GitHub upstream ----
const control = `${SCRATCH}/github-control.json`;
const archive = (tag, skills) => {
  const root = `${SCRATCH}/upstream/${tag}`;
  write(`${root}/repo/README.md`, `${tag}\n`);
  for (const [folder, name, body] of skills) write(`${root}/repo/skills/${folder}/SKILL.md`, skillMd(name, body));
  execFileSync('tar', ['-czf', `${SCRATCH}/upstream/${tag}.tar.gz`, '-C', root, 'repo']);
  return `${SCRATCH}/upstream/${tag}.tar.gz`;
};
const rev = (c) => c.repeat(40);
const repos = {
  pack: { revision: rev('a'), archives: {
    [rev('a')]: archive('pack-a', [['writer', 'api150-writer', 'v1'], ['reader', 'api150-reader', 'v1']]),
    [rev('b')]: archive('pack-b', [['writer', 'api150-writer', 'v2'], ['reader', 'api150-reader', 'v2'], ['added', 'api150-added', 'v1']]),
    [rev('c')]: archive('pack-c', [['writer', 'api150-writer', 'v3'], ['local', 'api150-local', 'clashes']]),
  } },
  clash: { revision: rev('d'), archives: { [rev('d')]: archive('clash', [['writer', 'api150-writer', 'other'], ['other', 'api150-other', 'x']]) } },
  clashlocal: { revision: rev('e'), archives: { [rev('e')]: archive('clashlocal', [['l', 'api150-local', 'x']]) } },
  noskills: { revision: rev('f'), archives: { [rev('f')]: archive('noskills', []) } },
};
const publish = () => fs.writeFileSync(control, JSON.stringify({ repos }));
publish();

const server = await startBuiltTestServer({ runtimeRoot: data, environment: { HOME, TMPDIR: `${SCRATCH}/tmp`, NODE_OPTIONS: `--import ${SCRATCH}/preload.mjs`, API150_GITHUB_CONTROL: control } });
const url = server.serverUrl;
const gql = async (query, variables = {}) => {
  const response = await fetch(`${url}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) });
  const payload = await response.json();
  return payload.errors ? { errors: payload.errors.map((e) => ({ message: e.message, code: e.extensions?.code, conflicts: e.extensions?.conflicts })) } : { data: payload.data };
};
const mark = () => server.output().length;
const lines = (from, pattern) => server.output().slice(from).split('\n').filter((l) => pattern.test(l));
const FALLBACK = /Falling back to team id/;
const NOTICE = /takes precedence; ignoring the runtime default copy/;
try {
  // ---- application package (application-owned Teams and agents) ----
  out.cases.appImport = await gql(`mutation($input:ImportApplicationPackageInput!){importApplicationPackage(input:$input){__typename}}`, { input: { sourceKind: 'LOCAL_PATH', source: `${SCRATCH}/app-package` } });
  await sleep(2000);

  // ---- definitions: listing and reading every ownership kind ----
  const AGENT = 'id name ownershipScope ownerTeamId ownerTeamName ownerOrgId ownerOrgName ownerApplicationId ownerApplicationName ownerPackageId ownerLocalApplicationId instructions';
  const TEAM = 'id name ownershipScope ownerTeamId ownerTeamName ownerOrgId ownerOrgName ownerApplicationId ownerApplicationName ownerPackageId ownerLocalApplicationId instructions coordinatorMemberName nodes { memberName ref refScope }';
  const list = await gql(`{ agentDefinitions { ${AGENT} } agentTeamDefinitions { ${TEAM} } agentOrgDefinitions { id name members { memberName ref refType refScope } } }`);
  const by = (a, b) => a.id.localeCompare(b.id);
  if (list.data) { list.data.agentDefinitions.sort(by); list.data.agentTeamDefinitions.sort(by); list.data.agentOrgDefinitions.sort(by); }
  out.cases.listing = list;
  out.cases.orgOwnedReads = {
    agent: await gql(`query($id:String!){agentDefinition(id:$id){ ${AGENT} }}`, { id: orgAgentId }),
    team: await gql(`query($id:String!){agentTeamDefinition(id:$id){ ${TEAM} }}`, { id: orgTeamId }),
    worker: await gql(`query($id:String!){agentDefinition(id:$id){ ${AGENT} }}`, { id: orgWorkerId }),
  };
  const ENDPOINTS = '{ from { kind address memberName definitionId coordinatorAddress coordinatorMemberName } to { kind address memberName definitionId coordinatorAddress coordinatorMemberName } }';
  const appTeam = list.data?.agentTeamDefinitions.find((t) => t.ownerApplicationId);
  out.cases.endpointCatalogs = {
    sharedTeam: await gql(`query($id:String!){agentTeamEndpointCatalog(id:$id) ${ENDPOINTS}}`, { id: 'api150-team' }),
    orgOwnedTeam: await gql(`query($id:String!){agentTeamEndpointCatalog(id:$id) ${ENDPOINTS}}`, { id: orgTeamId }),
    applicationTeam: appTeam ? await gql(`query($id:String!){agentTeamEndpointCatalog(id:$id) ${ENDPOINTS}}`, { id: appTeam.id }) : 'no application-owned team listed',
    org: await gql(`query($id:String!){agentOrgEndpointCatalog(id:$id) ${ENDPOINTS}}`, { id: 'api150-org' }),
  };

  // ---- UC-003 / AC-004 / REQ-004: save an agent inside a team, in every state of team.md ----
  const localId = buildTeamLocalAgentDefinitionId('api150-team', 'planner');
  const agentMd = `${teamDir}/agents/planner/agent.md`;
  const agentCfg = `${teamDir}/agents/planner/agent-config.json`;
  const teamMd = `${teamDir}/team.md`;
  const save = async (instructions) => {
    await sleep(3000); // let any reload caused by the file change finish before counting
    const before = [sha(agentMd), sha(agentCfg)];
    const from = mark();
    const result = await gql(`mutation($input:UpdateAgentDefinitionInput!){updateAgentDefinition(input:$input){ id instructions ownershipScope ownerTeamId ownerTeamName }}`, { input: { id: localId, instructions } });
    await sleep(1000);
    return { result, agentMdChanged: sha(agentMd) !== before[0], configChanged: sha(agentCfg) !== before[1], agentMdHasNewText: fs.readFileSync(agentMd, 'utf8').includes(instructions), fallbackWarnings: lines(from, FALLBACK).length };
  };
  const states = {};
  states.readable = await save('saved with readable team.md');
  write(teamMd, 'this file has no frontmatter\n');
  states.malformed = await save('saved with malformed team.md');
  rm(teamMd); fs.mkdirSync(teamMd);
  states.unreadable = await save('saved with unreadable team.md');
  rm(teamMd);
  states.absent = await save('saved with absent team.md');
  write(teamMd, teamMdText);
  states.restored = await save('saved after team.md restored');
  out.cases.teamLocalSave = states;

  // ---- the other writers of the same provider ----
  const appLocal = list.data?.agentDefinitions.find((a) => a.ownershipScope === 'TEAM_LOCAL' && a.ownerApplicationId);
  const update = (id, instructions) => gql(`mutation($input:UpdateAgentDefinitionInput!){updateAgentDefinition(input:$input){ id instructions ownershipScope ownerTeamId ownerApplicationId }}`, { input: { id, instructions } });
  out.cases.otherWrites = {
    applicationTeamLocal: appLocal ? await update(appLocal.id, 'application team-local edit') : 'no application team-local agent listed',
    shared: await update('api150-shared', 'shared edit'),
    orgOwnedAgent: await update(orgAgentId, 'must be refused'),
    orgOwnedWorker: await update(orgWorkerId, 'must be refused'),
    deleteShared: await gql(`mutation{deleteAgentDefinition(id:"api150-doomed"){ success message }}`),
    doomedFolderExists: fs.existsSync(`${data}/agents/api150-doomed`),
    deleteTeamLocal: await gql(`mutation($id:String!){deleteAgentDefinition(id:$id){ success message }}`, { id: localId }),
    orgFilesUnchanged: !fs.readFileSync(`${orgDir}/agents/guide/agent.md`, 'utf8').includes('must be refused') && !fs.readFileSync(`${orgDir}/agent-teams/squad/agents/worker/agent.md`, 'utf8').includes('must be refused'),
  };

  // ---- Reload after an on-disk Team edit (the Team service's own full reload is gone) ----
  write(`${teamDir}/team-config.json`, teamConfig([{ memberName: 'planner', ref: 'planner', refScope: 'team_local' }, { memberName: 'helper', ref: 'api150-shared', refScope: 'shared' }], 'planner'));
  out.cases.reload = {
    mutation: await gql(`mutation{reloadAgentPackageDefinitions}`),
    team: await gql(`{agentTeamDefinition(id:"api150-team"){ nodes { memberName ref refScope } }}`),
  };

  // ---- GitHub skill source: add and update, with name conflicts (inspectGitHubSkillSource) ----
  const SOURCE = 'sourceId sourceKind path skillCount isDefault github { repositoryUrl defaultBranch installedRevision latestRevision status lastError }';
  const OP = `sources { ${SOURCE} } warnings`;
  const importRepo = async (repositoryUrl) => { const from = mark(); const result = await gql(`mutation($u:String!){importGitHubSkillSource(repositoryUrl:$u){ ${OP} }}`, { u: repositoryUrl }); await sleep(300); return { result, notices: lines(from, NOTICE).map((l) => l.slice(l.indexOf("Skill '"))).sort() }; };
  const sources = async () => (await gql(`{skillSources { ${SOURCE} } skillSourceRegistryError}`));
  const skills = async () => { const r = await gql('{skills { name content rootPath isDisabled }}'); r.data?.skills.sort((a, b) => a.name.localeCompare(b.name)); return r.data ? r.data.skills.filter((s) => s.name.startsWith('api150-')) : r; };
  const github = {};
  // the user adds their own runtime-default folders as skill folders (tier 4), so a later source with the same name takes precedence with a notice
  for (const [key, folder] of [['addCodexDefaults', `${HOME}/.codex/skills`], ['addClaudeDefaults', `${HOME}/.claude/skills`]]) {
    github[key] = await gql(`mutation($p:String!){addSkillSource(path:$p){ sourceKind path skillCount }}`, { p: folder });
  }
  github.createLocalSkill = await gql(`mutation{createSkill(input:{name:"api150-local", description:"local", content:"keep"}){ name }}`);
  github.importPack = await importRepo('https://github.com/api150-org/pack');
  github.importPackAgain = await importRepo('https://github.com/api150-org/pack.git/');
  github.importClashWithSource = await importRepo('https://github.com/api150-org/clash');
  github.importClashWithLocal = await importRepo('https://github.com/api150-org/clashlocal');
  github.importWithoutSkills = await importRepo('https://github.com/api150-org/noskills');
  github.afterImports = { sources: await sources(), skills: await skills() };
  const packRow = github.afterImports.sources.data?.skillSources.find((s) => s.github);
  const updateSource = async () => { const from = mark(); const result = await gql(`mutation($id:String!){updateGitHubSkillSource(sourceId:$id){ ${OP} }}`, { id: packRow.sourceId }); await sleep(300); return { result, notices: lines(from, NOTICE).map((l) => l.slice(l.indexOf("Skill '"))).sort() }; };
  if (packRow) {
    await gql('mutation{disableSkill(name:"api150-writer"){ name }}');
    repos.pack.revision = rev('b'); publish();
    github.updateToB = await updateSource(); // the old generation must not count as a conflict with the new one
    github.afterB = { sources: await sources(), skills: await skills() };
    repos.pack.revision = rev('c'); publish();
    github.updateToConflictingC = await updateSource();
    github.afterC = { sources: await sources(), skills: await skills() };
  }
  // local skill source add shares the name check (its return value was removed)
  for (const [key, name] of [['localConflict', 'api150-local'], ['localDefaultNotice', 'api150-default-only'], ['localFresh', 'api150-fresh']]) {
    write(`${SCRATCH}/local-sources/${key}/${name}/SKILL.md`, skillMd(name, key));
    const from = mark();
    const result = await gql(`mutation($p:String!){addSkillSource(path:$p){ sourceKind path skillCount }}`, { p: `${SCRATCH}/local-sources/${key}` });
    await sleep(300);
    github[key] = { result, notices: lines(from, NOTICE).map((l) => l.slice(l.indexOf("Skill '"))).sort() };
  }
  if (packRow) github.remove = await gql(`mutation($id:String!){removeGitHubSkillSource(sourceId:$id){ ${OP} }}`, { id: packRow.sourceId });
  out.cases.githubSkillSources = github;
  out.serverLog = {
    preloadActive: server.output().includes('API150_PRELOAD_ACTIVE'),
    unexpectedGithub: lines(0, /API150_UNEXPECTED_GITHUB/),
    programmingErrors: lines(0, /TypeError|ReferenceError|SyntaxError|is not a function|is not defined|Cannot read properties/),
  };
} finally {
  fs.writeFileSync(`${SCRATCH}/server-${label}.log`, server.output());
  await server.stop().catch((error) => { out.stopError = String(error.message ?? error); });
  await removeOwnedTestRuntime(data);
  // Normalise only what differs between two runs of the same build: ids, times, random folder suffixes.
  const text = JSON.stringify(out, null, 1)
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, '<uuid>')
    .replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z/g, '<time>');
  fs.writeFileSync(outFile, `${text}\n`);
}
