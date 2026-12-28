// The team of the journeys: a lead without the tools, and the real Computer Use Operator definition as its member.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'
import { CORE, NODE_URL, OUT, J, credential, gql, sh, sleep, until } from './env.mjs'
const require = createRequire(`${CORE}/autobyteus-server-ts/package.json`)
const WebSocket = require('ws')
const saved = path.join(J, 'team.json')
export const createTeam = async () => {
  sh('mkdir -p /home/tester/ws')
  const defs = (await gql('{ agentDefinitions { id name toolNames } }')).agentDefinitions
  const operator = defs.find((d) => d.name === 'Computer Use Operator')
  const lead = (await gql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}',
    { input: { name: `journey-lead-${Date.now() % 100000}`, role: 'assistant', description: 'lead', instructions: 'Follow the request.', toolNames: ['read_file'], skillNames: [] } })).createAgentDefinition.id
  const team = (await gql('mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}', { input: {
    name: `journey-team-${Date.now() % 100000}`, description: 'journeys', instructions: 'Wait for a message.', coordinatorMemberName: 'lead',
    nodes: [{ memberName: 'lead', ref: lead, refScope: 'SHARED' }, { memberName: 'operator', ref: operator.id, refScope: 'SHARED' }] } })).createAgentTeamDefinition.id
  const models = (await gql('mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}')).reloadProviderModelCatalog.llmModels.map((m) => m.modelIdentifier)
  const launch = { runtimeKind: 'autobyteus', llmModelIdentifier: models.find((m) => m.startsWith('scripted-desktop-model')), autoExecuteTools: true, workspaceRootPath: '/home/tester/ws' }
  const run = (await gql('mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}', { input: {
    teamDefinitionId: team, teamConfigs: [{ teamAddress: '/', ...launch }],
    memberConfigs: [{ memberAddress: '/lead', agentDefinitionId: lead, ...launch }, { memberAddress: '/operator', agentDefinitionId: operator.id, ...launch }] } })).createAgentTeamRun
  if (!run.success) throw new Error(run.message)
  const tree = (await gql('query($teamRunId:String!){ getTeamRunResumeConfig(teamRunId:$teamRunId){ executionTree } }', { teamRunId: run.teamRunId })).getTeamRunResumeConfig.executionTree
  const found = []
  const walk = (v) => { if (v && typeof v === 'object') { if (v.address === '/operator' && v.agent_run_id) found.push(v.agent_run_id); Object.values(v).forEach(walk) } }
  walk(tree)
  if (!found[0]) throw new Error('no operator run id in the tree')
  const info = { teamRunId: run.teamRunId, operatorRunId: found[0], operatorDefinitionId: operator.id, operatorTools: operator.toolNames.filter((n) => n.includes('desktop')), model: launch.llmModelIdentifier }
  fs.writeFileSync(saved, JSON.stringify(info, null, 2))
  return info
}
export const team = () => JSON.parse(fs.readFileSync(saved, 'utf8'))
/** Sends one message to the operator member over the team's composer socket and waits for the scripted steps to end. */
export const tell = async (info, caseId, steps, ms = 180_000) => {
  fs.writeFileSync(path.join(OUT, `script-${caseId}.json`), JSON.stringify(steps))
  const socket = new WebSocket(`${NODE_URL.replace(/^http/, 'ws')}/ws/agent-team/${info.teamRunId}?access_token=${credential}`)
  const frames = []
  socket.on('message', (raw) => { try { frames.push(JSON.parse(String(raw))) } catch {} })
  await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject) })
  await until('socket', () => frames.some((f) => f.type === 'TEAM_EXECUTION_VIEW_SNAPSHOT'), 30_000)
  socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { agent_run_id: info.operatorRunId, content: `CASE:${caseId} go`, message_id: `m-${Date.now()}`, dedupe_key: `agent_run_input:e2e:m-${Date.now()}`, context_file_paths: [], image_urls: [] } }))
  const results = () => { try { return fs.readFileSync(path.join(OUT, `model-results-${caseId}.jsonl`), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) } catch { return [] } }
  try { await until(`${steps.length} tool results`, () => results().length >= steps.length, ms) } finally { fs.writeFileSync(path.join(OUT, `frames-${caseId}.json`), JSON.stringify(frames.map((f) => f.type))); await sleep(500); socket.close() }
  return results()
}
