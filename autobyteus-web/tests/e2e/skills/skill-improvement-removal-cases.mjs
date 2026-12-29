// Skill Improvement removed (ticket remove-skill-improvement, autobyteus-205). Registered by
// delegated-launch-defaults-probe.mjs (same owned stack: real Chrome → Nuxt dev → built backend with the scripted AGY CLI,
// whose argv log shows each launch's `--model` and `--conversation`; owned temp data root and HOME; no credentials).
//
// Cases:
//   SIR-001 (BEH-003) `send_message_to` by run id, the path that went through the removed grant check, through real
//           tool calls typed into the composer:
//           - standalone → standalone (live path, `DELIVERED`, the target runs);
//           - an unknown run id (`TARGET_AGENT_RUN_NOT_ACTIVE`);
//           - a Team run's coordinator → the other member (root path; the member runs);
//           - a delegated Team copy's run id (`TARGET_IS_TEAM_RUN`, naming its coordinator); then its coordinator by
//             run id (root path; it runs).
// Run alone: pnpm -C autobyteus-web test:e2e:skill-improvement-removal --output-dir <fresh dir>
// test-catalog-run: --cases SIR-001
import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { historyEntriesOfFrames } from '../helpers/history-entries.mjs'

export function registerSkillImprovementRemovalCases(h) {
  const { defineCase, assert, waitFor, sel, settle, shot, gql, pick,
    newChatFor, chooseModel, typeAndSend, callFromComposer, conversationText, openTeamRun,
    agyLaunchDetailsOf, teamTree, teamRunIds, AGY, MODEL, ALT, env } = h

  const tag = () => randomUUID().slice(0, 4)
  const createAgent = async (name, defaultLaunchConfig = null) => (await gql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}', { input: {
    name, description: `${name}.`, instructions: 'Follow the request.', toolNames: [], ...(defaultLaunchConfig ? { defaultLaunchConfig } : {}) } })).createAgentDefinition.id
  const createTeam = async (name, nodes, coordinator, defaultLaunchConfig = null) => (await gql('mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}', { input: {
    name, description: `${name}.`, instructions: 'Work together.', coordinatorMemberName: coordinator, handoffs: [],
    ...(defaultLaunchConfig ? { defaultLaunchConfig } : {}),
    nodes: Object.entries(nodes).map(([memberName, ref]) => ({ memberName, ref, refScope: 'SHARED' })) } })).createAgentTeamDefinition.id
  const segmentOf = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
  const launches = (runId) => agyLaunchDetailsOf(runId)
  const waitLaunches = (label, runId, count) => waitFor(label, async () => { const l = await launches(runId); return l.length >= count ? l : null }, 90000, 1000)
  const codeOf = (text) => /"code":"([A-Z_]+)"/.exec(text)?.[1] ?? null
  const accepted = (text) => text.includes('"accepted":true')
  /** A standalone chat for an agent, started from the Agents page (as `startManagerChat` does). */
  const startChat = async (page, name, firstMessage) => {
    await newChatFor(page, '/agents', name)
    await chooseModel(page, page.locator(sel('chat-composer')), AGY, MODEL)
    await typeAndSend(page, firstMessage)
    await page.waitForURL((u) => /\/chat\?id=/.test(u.toString()) && !/id=temp-/.test(u.toString()), { timeout: 180000 })
    const runId = new URL(page.url().includes('#') ? page.url().split('#')[1] : page.url(), 'http://probe.local').searchParams.get('id')
    await page.locator('[data-testid="agent-workspace-surface"]').waitFor({ timeout: 120000 }); await settle(page, 1500)
    return runId
  }
  /** A Team run started from the Agent Teams page; returns its run id and its members' run ids by member name. */
  const startTeamRun = async (page, teamDefinitionId, teamName, firstMessage) => {
    await newChatFor(page, '/agent-teams', teamName)
    await chooseModel(page, page.locator(sel('chat-composer')), AGY, MODEL)
    const before = new Set(await teamRunIds(teamDefinitionId))
    await typeAndSend(page, firstMessage)
    await page.waitForURL(/\/workspace/, { timeout: 180000 })
    const teamRunId = await waitFor('new team run', async () => (await teamRunIds(teamDefinitionId)).find((id) => !before.has(id)), 60000)
    const tree = await teamTree(teamRunId)
    const members = Object.fromEntries((pick(tree, 'rootTeam')?.members ?? []).map((m) => [String(m.address).slice(1), pick(m, 'agentRunId')]))
    return { teamRunId, members }
  }
  const selectTeamMember = async (page, teamRunId, address) => {
    await page.locator(sel(`workspace-team-member-${teamRunId}-${address}`)).click(); await settle(page, 1500)
  }
  /** The message reached the target: its text is in a file of the target's own memory folder (its stored traces). */
  const receivedBy = (runId, marker) => waitFor(`${runId} received ${marker}`, async () => {
    const { dataRoot } = env()
    const grep = async (dir, depth) => {
      for (const entry of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
        const sub = path.join(dir, entry.name)
        if (entry.isDirectory()) {
          if (entry.name === runId) { if (await grepFiles(sub)) return true } else if (depth > 0 && await grep(sub, depth - 1)) return true
        }
      }
      return false
    }
    const grepFiles = async (dir) => {
      for (const entry of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
        const sub = path.join(dir, entry.name)
        if (entry.isFile() && (await fs.readFile(sub, 'utf8').catch(() => '')).includes(marker)) return true
      }
      return false
    }
    return grep(path.join(dataRoot, 'memory'), 5)
  }, 60000, 1000)
  // autobyteus-688 DEC-014: the run's stored rows (its history read).
  const runProjection = async (runId) => JSON.stringify({ runId, conversation: historyEntriesOfFrames((await gql('query($r:String!){agentRunHistoryPage(agentRunId:$r){frames}}', { r: runId })).agentRunHistoryPage.frames) })
  // -------------------------------------------------------------------------------------------
  defineCase('SIR-001', 'BEH-003: send_message_to by run id through real tool calls: standalone → standalone delivered, unknown run not active, Team member → member, a Team copy\'s run id refused naming its coordinator, its coordinator reached', async (page) => {
    const r = {}
    const t = tag()
    r.names = { a: `Sender ${t}`, b: `Receiver ${t}`, team: `Relay Team ${t}`, pair: `Relay Pair ${t}` }
    await createAgent(r.names.a); await createAgent(r.names.b)
    const lead = await createAgent(`Relay Lead ${t}`); const member = await createAgent(`Relay Member ${t}`)
    r.teamDefinitionId = await createTeam(r.names.team, { lead, member }, 'lead')
    await createTeam(r.names.pair, { lead, member }, 'lead', { runtimeKind: AGY, llmModelIdentifier: ALT })

    // Standalone → standalone: the live-run path.
    r.b = await startChat(page, r.names.b, 'Hello. Marker SIR1-B.')
    await waitFor('B answered', async () => /SIR1-B[\s\S]*OK/.test(await conversationText(page)), 60000)
    r.a = await startChat(page, r.names.a, 'Hello. Marker SIR1-A.')
    await waitFor('A answered', async () => /SIR1-A[\s\S]*OK/.test(await conversationText(page)), 60000)
    r.toB = await callFromComposer(page, 'A → B by run id', 'send_message_to', { target_agent_run_id: r.b, content: 'Peer note SIR1-PEER-MARKER.' })
    assert(accepted(r.toB) && codeOf(r.toB) === 'DELIVERED', 'standalone → standalone should be DELIVERED', r.toB)
    r.bReceived = await receivedBy(r.b, 'SIR1-PEER-MARKER')
    r.bProjectionHasMessage = (await waitFor('B conversation has the message', async () => { const p = await runProjection(r.b); return p.includes('SIR1-PEER-MARKER') ? p : null }, 60000, 1000)).includes('SIR1-PEER-MARKER')
    r.toUnknown = await callFromComposer(page, 'A → unknown run id', 'send_message_to', { target_agent_run_id: `no_such_run_${t}`, content: 'Anyone?' })
    assert(!accepted(r.toUnknown) && codeOf(r.toUnknown) === 'TARGET_AGENT_RUN_NOT_ACTIVE', 'an unknown run id should be TARGET_AGENT_RUN_NOT_ACTIVE', r.toUnknown)

    // A delegated Team copy: its team run id is refused (naming the coordinator); the coordinator is reached by run id.
    r.copyCall = await callFromComposer(page, 'A delegates the Pair', 'delegate_task', { recipient_address: `/${segmentOf(r.names.pair)}`, description: 'Pair work SIR1.' })
    r.copyTeam = /"target_team_run_id":"([^"]+)"/.exec(r.copyCall)?.[1]
    r.copyLead = /"target_team_coordinator_agent_run_id":"([^"]+)"/.exec(r.copyCall)?.[1]
    assert(r.copyCall.includes('"delegated":true') && r.copyTeam && r.copyLead, 'Pair copy not delegated', r.copyCall)
    await waitLaunches('copy lead started', r.copyLead, 1)
    r.toCopyTeam = await callFromComposer(page, 'A → the copy\'s team run id', 'send_message_to', { target_agent_run_id: r.copyTeam, content: 'To the team.' })
    assert(!accepted(r.toCopyTeam) && codeOf(r.toCopyTeam) === 'TARGET_IS_TEAM_RUN' && r.toCopyTeam.includes(r.copyLead), 'a Team copy\'s run id should be TARGET_IS_TEAM_RUN naming its coordinator', r.toCopyTeam)
    r.toCopyLead = await callFromComposer(page, 'A → the copy\'s coordinator by run id', 'send_message_to', { target_agent_run_id: r.copyLead, content: 'Copy note SIR1-COPY-MARKER.' })
    assert(accepted(r.toCopyLead), 'the copy\'s coordinator should accept', r.toCopyLead)
    r.toCopyLeadCode = codeOf(r.toCopyLead)
    r.copyLeadReceived = await receivedBy(r.copyLead, 'SIR1-COPY-MARKER')

    // A Team run: the coordinator → the other member by run id (root path).
    const team = await startTeamRun(page, r.teamDefinitionId, r.names.team, 'Hello team. Marker SIR1-TEAM.')
    r.teamRunId = team.teamRunId; r.teamMembers = team.members
    await waitLaunches('Team lead answered', r.teamMembers.lead, 1)
    await openTeamRun(page, r.teamRunId, r.teamDefinitionId)
    await selectTeamMember(page, r.teamRunId, '/lead')
    r.toMember = await callFromComposer(page, 'lead → member by run id', 'send_message_to', { target_agent_run_id: r.teamMembers.member, content: 'Member note SIR1-MEMBER-MARKER.' })
    assert(accepted(r.toMember), 'a Team member should accept a message from its coordinator by run id', r.toMember)
    r.toMemberCode = codeOf(r.toMember)
    r.memberReceived = await receivedBy(r.teamMembers.member, 'SIR1-MEMBER-MARKER')
    await waitLaunches('member ran', r.teamMembers.member, 1)
    await shot(page, 'SIR-001-team-lead-to-member-1280', 1280)
    return r
  })
}
