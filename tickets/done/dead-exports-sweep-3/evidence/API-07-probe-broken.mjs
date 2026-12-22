// API-07 | c7bf5cc295 | 2026-12-22 | script as run (/tmp/api150/probe-broken.mjs) by API-01-run.sh's pattern: ./run-broken.sh {candidate|base}
// autobyteus-150 API-07: broken agent.md / team.md files as the product reports them. Usage: node probe-broken.mjs <label> <out.json>
import fs from 'node:fs';
import path from 'node:path';
const WT = '/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-3';
const S = `${WT}/autobyteus-server-ts`;
const { testRuntimeRoot, startBuiltTestServer, removeOwnedTestRuntime } = await import(`${WT}/test-support/live-e2e/test-runtime-bootstrap.mjs`);
const [label, outFile] = process.argv.slice(2);
const data = path.join(testRuntimeRoot, 'api150-run');
const HOME = '/tmp/api150/home';
fs.rmSync(data, { recursive: true, force: true }); fs.mkdirSync(HOME, { recursive: true });
const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
const md = (name) => `---\nname: ${name}\ndescription: API150\ncategory: testing\n---\n\nBody\n`;
const teamConfig = (lead) => JSON.stringify({ coordinatorMemberName: lead, members: [{ memberName: lead, ref: lead, refScope: 'team_local' }], handoffs: [], avatarUrl: null, defaultLaunchConfig: null });
write(`${data}/agents/broken-shared/agent.md`, 'no frontmatter\n'); write(`${data}/agents/broken-shared/agent-config.json`, '{}');
write(`${data}/agent-teams/good-team/team.md`, md('good-team')); write(`${data}/agent-teams/good-team/team-config.json`, teamConfig('member'));
write(`${data}/agent-teams/good-team/agents/member/agent.md`, 'no frontmatter either\n'); write(`${data}/agent-teams/good-team/agents/member/agent-config.json`, '{}');
write(`${data}/agent-teams/broken-team/team.md`, 'no frontmatter\n'); write(`${data}/agent-teams/broken-team/team-config.json`, teamConfig('solo'));
write(`${data}/agent-teams/broken-team/agents/solo/agent.md`, md('solo')); write(`${data}/agent-teams/broken-team/agents/solo/agent-config.json`, '{}');
const out = { label, getDisabledSkillsInBuild: fs.readFileSync(`${S}/dist/skills/services/skill-service.js`, 'utf8').includes('getDisabledSkills') };
const server = await startBuiltTestServer({ runtimeRoot: data, environment: { HOME, TMPDIR: '/tmp/api150/tmp' } });
const gql = async (query) => { const r = await (await fetch(`${server.serverUrl}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }) })).json(); return r.errors ? { errors: r.errors.map((e) => e.message) } : { data: r.data }; };
const F = 'kind definitionId code reason definitionPath usingLastGood';
const byId = (r) => { r.data?.definitionProblems.sort((a, b) => a.definitionId.localeCompare(b.definitionId)); return r; };
try {
  out.agentProblems = byId(await gql(`{definitionProblems(kind:AGENT){ ${F} }}`));
  out.teamProblems = byId(await gql(`{definitionProblems(kind:AGENT_TEAM){ ${F} }}`));
  out.agents = await gql('{agentDefinitions{ id loadIssue { code reason definitionPath } }}');
  out.teams = await gql('{agentTeamDefinitions{ id loadIssues { kind definitionId code reason definitionPath } }}');
  out.agents.data?.agentDefinitions.sort((a, b) => a.id.localeCompare(b.id));
  out.parseWarnings = server.output().split('\n').filter((l) => /due to parse error|ParseError/.test(l)).map((l) => l.replace(/^\{.*$/, '')).filter(Boolean).sort();
} finally {
  await server.stop().catch((e) => { out.stopError = String(e.message ?? e); });
  await removeOwnedTestRuntime(data);
  fs.writeFileSync(outFile, `${JSON.stringify(out, null, 1).split(data).join('<DATA>')}\n`);
}
