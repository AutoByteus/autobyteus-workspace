// autobyteus-681 investigation: one Claude Agent SDK Team member doing several tool calls (one in the background) on an
// isolated node; records every Team-stream frame, then the member's stored projection. Synthetic data only.
import fs from 'node:fs'; import fsp from 'node:fs/promises'; import os from 'node:os'; import path from 'node:path'; import net from 'node:net';
import { spawn } from 'node:child_process'; import { randomUUID } from 'node:crypto'; import { createRequire } from 'node:module';
const WT = '/Users/normy/autobyteus_org/autobyteus-worktrees/response-blocks-681';
const { attachToProbeProcess, ownerHeaders, ownerSocketUrl, withNodeCredential, redactCredentials } = await import(`${WT}/autobyteus-web/tests/e2e/fixtures/probe-node-access.mjs`);
const { waitRunSocketReady } = await import(`${WT}/autobyteus-web/tests/e2e/fixtures/run-socket-ready.mjs`);
attachToProbeProcess();
const require = createRequire(`${WT}/autobyteus-web/package.json`); const WS = require('ws');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (label, f, ms) => { const end = Date.now() + ms; while (Date.now() < end) { const v = await f(); if (v) return v; await sleep(250); } throw new Error(`Timed out: ${label}`); };
const freePort = () => new Promise((res) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => res(port)); }); });
const dataRoot = fs.realpathSync(await fsp.mkdtemp(path.join(os.tmpdir(), 'sd681-node-')));
for (const d of ['db', 'logs', 'memory', 'temp_workspace', 'workspace']) await fsp.mkdir(path.join(dataRoot, d));
const port = await freePort(); const base = `http://127.0.0.1:${port}`;
const env = withNodeCredential({ PATH: process.env.PATH, HOME: os.homedir(), USER: process.env.USER, LOGNAME: process.env.LOGNAME, TMPDIR: process.env.TMPDIR,
  APP_ENV: 'development', DB_TYPE: 'sqlite', DATABASE_URL: `file:${path.join(dataRoot, 'db', 'development.db')}`, AUTOBYTEUS_SERVER_HOST: base,
  AUTOBYTEUS_LOG_DIR: path.join(dataRoot, 'logs'), AUTOBYTEUS_MEMORY_DIR: path.join(dataRoot, 'memory'), AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace') });
await fsp.writeFile(path.join(dataRoot, '.env'), `APP_ENV=development\nDB_TYPE=sqlite\nDATABASE_URL=${env.DATABASE_URL}\nAUTOBYTEUS_SERVER_HOST=${base}\n`);
await new Promise((res, rej) => { const m = spawn('corepack', ['pnpm', '-C', path.join(WT, 'autobyteus-server-ts'), 'exec', 'prisma', 'migrate', 'deploy', '--schema', './prisma/schema.prisma'], { cwd: WT, env, stdio: ['ignore', 'ignore', 'pipe'] }); let e=''; m.stderr.on('data', d => e += d); m.on('exit', c => c === 0 ? res() : rej(new Error('migrate ' + c + ' ' + e.slice(-400)))); });
const log = fs.createWriteStream(path.join(out, 'backend.log'));
const backend = spawn(process.execPath, [path.join(WT, 'autobyteus-server-ts/dist/app.js'), '--host', '127.0.0.1', '--port', String(port), '--data-dir', dataRoot], { cwd: path.join(WT, 'autobyteus-server-ts'), env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
backend.stdout.on('data', (d) => log.write(redactCredentials(String(d)))); backend.stderr.on('data', (d) => log.write(redactCredentials(String(d))));
const gql = async (query, variables = {}) => { const r = await fetch(`${base}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) }); const b = await r.json(); if (b.errors?.length) throw new Error(JSON.stringify(b.errors)); return b.data; };
const result = { dataRoot, frames: [], projection: null, error: null };
try {
  await until('backend', async () => { try { return (await fetch(`${base}/rest/health`)).ok; } catch { return false; } }, 120000);
  const workspace = path.join(dataRoot, 'workspace');
  await gql('mutation($input:CreateWorkspaceInput!){createWorkspace(input:$input){workspaceId}}', { input: { rootPath: workspace } }).catch(() => undefined);
  const tag = randomUUID().slice(0, 4);
  const lead = (await gql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}', { input: { name: `Tool Runner ${tag}`, role: 'assistant', description: 'runs commands', instructions: 'Follow the request exactly.', toolNames: [] } })).createAgentDefinition.id;
  const teamDef = (await gql('mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}', { input: { name: `Tool Team ${tag}`, description: 't', instructions: 'Work.', coordinatorMemberName: 'lead', nodes: [{ memberName: 'lead', ref: lead, refScope: 'SHARED' }] } })).createAgentTeamDefinition.id;
  const models = (await gql('query($r:String){providerModelCatalogSnapshots(runtimeKind:$r){llmModels{modelIdentifier}}}', { r: 'claude_agent_sdk' })).providerModelCatalogSnapshots.flatMap((s) => s.llmModels.map((m) => m.modelIdentifier));
  const model = models.find((id) => /haiku/i.test(id)) ?? models[0]; result.model = model; result.models = models;
  const config = { workspaceRootPath: workspace, llmModelIdentifier: model, llmConfig: null, autoExecuteTools: true, runtimeKind: 'claude_agent_sdk' };
  const team = (await gql('mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}', { input: { teamDefinitionId: teamDef, teamConfigs: [{ teamAddress: '/', ...config }], memberConfigs: [{ memberAddress: '/lead', agentDefinitionId: lead, ...config }] } })).createAgentTeamRun;
  if (!team.success) throw new Error(team.message);
  const tree = (await gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}', { id: team.teamRunId })).getTeamRunResumeConfig.executionTree;
  const leadRunId = tree.root_team.members.find((m) => m.address === '/lead').agent_run_id;
  result.teamRunId = team.teamRunId; result.leadRunId = leadRunId;
  const route = `agent-team/${team.teamRunId}`;
  const socket = new WS(ownerSocketUrl(`${base.replace(/^http/, 'ws')}/ws/${route}`));
  const frames = []; const t0 = Date.now();
  socket.on('message', (raw) => { try { const f = JSON.parse(String(raw)); frames.push(f); result.frames.push({ ms: Date.now() - t0, f }); } catch {} });
  await new Promise((res, rej) => { socket.once('open', res); socket.once('error', rej); });
  await waitRunSocketReady(frames, route);
  const prompt = fs.readFileSync(process.env.SD681_PROMPT, 'utf8');
  socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { content: prompt, context_file_paths: [], image_urls: [], agent_run_id: leadRunId, message_id: randomUUID(), dedupe_key: randomUUID() } }));
  const settled = () => { const st = frames.filter((f) => f.type === 'AGENT_STATUS').at(-1)?.payload; return st && st.status === 'idle' && st.background_tasks_running === 0; };
  let quietSince = 0; const minNotices = Number(process.env.SD681_NOTICES || 1);
  await until('settled', async () => { if (!(settled() && frames.filter((f) => f.type === 'SYSTEM_TASK_NOTIFICATION').length >= minNotices)) { quietSince = 0; return false; } if (!quietSince) quietSince = Date.now(); return Date.now() - quietSince > 15000; }, Number(process.env.SD681_MAX_MS || 420000)).catch((e) => { result.note = e.message; });
  socket.close();
  result.projection = (await gql('query($t:String!,$a:String!){getTeamMemberRunProjection(teamRunId:$t,agentRunId:$a){conversation activities hasEarlierActiveTraceEvents}}', { t: team.teamRunId, a: leadRunId })).getTeamMemberRunProjection;
  const FRAG = "fragment EventMonitorActiveTracePageFields on EventMonitorActiveTracePage {\n    beforeCursor\n    hasEarlier\n    loadedEarlierCount\n    activeGeneration\n    cursorStatus\n    events {\n      eventId\n      turnGroupId\n      occurredAtMs\n      visuals {\n        ... on EventMonitorUserVisual {\n          kind visualId eventId kindOrdinal text peerOwnerNode\n          attachments { attachmentId fileType fileName locator }\n        }\n        ... on EventMonitorInterAgentVisual {\n          kind visualId eventId kindOrdinal senderAgentRunId senderAddress text\n          attachments { attachmentId fileType fileName locator }\n        }\n        ... on EventMonitorAssistantTextVisual { kind visualId eventId kindOrdinal content }\n        ... on EventMonitorThinkingVisual { kind visualId eventId kindOrdinal content }\n        ... on EventMonitorToolCardVisual {\n          kind visualId eventId kindOrdinal invocationId cardKind toolName statusKey errorMessage\n          summaryArgs\n          approvalTarget {\n            agentRunId\n          }\n        }\n        ... on EventMonitorMediaVisual { kind visualId eventId kindOrdinal mediaType urls }\n        ... on EventMonitorCompactionVisual {\n          kind visualId eventId kindOrdinal activityId phase message turnId rawTraceCount semanticFactCount provider\n        }\n      }\n    }\n  }";
  result.pages = []; let cursor = null;
  for (let i = 0; i < 50; i++) { const page = (await gql(`query($t:String!,$a:String!,$c:String){getTeamMemberEventMonitorActiveTracePage(teamRunId:$t,agentRunId:$a,beforeCursor:$c){...EventMonitorActiveTracePageFields}} ${FRAG}`, { t: result.teamRunId, a: result.leadRunId, c: cursor })).getTeamMemberEventMonitorActiveTracePage; result.pages.push(page); if (!page.hasEarlier || !page.beforeCursor) break; cursor = page.beforeCursor; }
} catch (error) { result.error = String(error?.message ?? error); }
finally {
  fs.writeFileSync(path.join(out, 'capture.json'), redactCredentials(JSON.stringify(result, null, 1)));
  try { process.kill(-backend.pid, 'SIGTERM'); } catch {}
  await sleep(2000); try { process.kill(-backend.pid, 'SIGKILL'); } catch {}
  await fsp.rm(dataRoot, { recursive: true, force: true }).catch(() => {});
  console.log('done', result.error ?? 'ok', 'frames', result.frames.length);
  process.exit(0);
}
