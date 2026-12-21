// Delegated launch defaults probe (ticket delegated-launch-config-defaults, SR-002).
//
// Real browser (Chrome via playwright-core) → real Nuxt dev → real backend (`dist/app.js`) with scripted runtimes only,
// no inference and no credentials. Every run is started, driven, stopped and reopened through the UI:
// - AGY: a probe-owned wrapper around `autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs`. A message containing
//   `CALL_TOOL:{…}` makes the agent call the real agent tool and answer `CALLED:<result>` (the user types it into the
//   composer, standing in for a model's tool call); anything else is answered `OK`. The wrapper answers `agy models` from
//   a probe-owned file, so the probe can retire a model while a run is active (AC-006).
// - Grok Build: the recorded-fixture fake CLI (a second runtime). Codex: a command path that does not exist (unavailable).
// Everything runs in an owned temp data root and HOME on free ports with a sanitized environment; the user's app and
// `~/.autobyteus` are never touched.
//
// Definitions: Build team (no default) = lead, engineer (Grok), reviewer (AGY ALT), unoffered (AGY model not offered);
// Pair team (default AGY ALT) = lead, engineer (Grok), unoffered; Squad team (default AGY model not offered) = lead,
// engineer (Grok), reviewer (ALT), offline (Codex), unoffered, badsettings (Grok model + an invalid value of its declared effort),
// incomplete (runtime only); Writer (ALT); Plain (none); Org (default AGY) = writer + placed Pair; Host Org = manager.
//
// Cases:
//   DLP-001 (AC-011, AC-013, DEC-009, AR-003) New chat for the Build team: seeded rows, unusable-default note, root changes
//           keep seeded rows (also when equal to the root), member edit, reset; Run → the team run has what was shown.
//   DLP-002 (AC-012) Org launch page seeds the placed team and agents; Run → readback.
//   DLP-003 (AC-001, AC-003..AC-005, AC-010; DS-004 b) Manager chat started from the UI. From its composer: the Squad
//           copy (five notes: team default + four reasons), the Pair delegated (note), the Writer delegated (no note), a
//           second Pair copy (the same note: each copy is resolved on its own), an outside send_message_to (not found). From
//           the copy lead's own conversation: a teammate delegation (refused, collaboration-model-contract), a helper copy
//           (its note, again on the second copy), a message to the Grok engineer (its Grok reply shows). Settings lists every
//           row read-only; the run's own settings stay editable.
//   DLP-004 (AC-010) A Team run (New chat) and an Org run (Org launch page) whose manager delegates the Squad and the Pair
//           from the composer: their Settings list the rows.
//   DLP-005 (AC-006, REQ-004) Manager chat on a model that is then retired: a delegation that needs the inherited layer
//           fails in the conversation with today's text and adds nothing, an outside message is not found; an own usable
//           default works.
//   DLP-006 (AC-009, QR-002) Agent and Team runs whose Team copies' own files are given the released pre-change shape
//           (no launch sources, no member launches, `taskAgent.origin`) while the backend is down, and whose own-file
//           completion (20261019_delegated_copy_own_file_complete_v1) has not run, as after an upgrade: the restarted
//           backend converts them; Settings shows "Source not recorded" and the Team values; a copy member then starts
//           on the Team value.
//   DLP-008 (AC-011, SR-005) The user's journey: a plain New chat from the Chat nav, text typed, the heading switcher
//           to the Build team: its members are seeded (and the unusable default noted); the text and the root are kept.
//   DLP-009 (AC-011, AC-012, SR-005) Carried starts seed members: New chat Team A → Team B (B's seeds only), New chat →
//           an Org (placed team and agents seeded; Run launches what is shown), the Org launch page switcher → a Team.
//   DLP-010 (DS-006 preserved) "+" on a Team run copies its recorded member settings and seeds nothing.
//   DCP-001 (delegated-copy-model-change AC-001, AC-002, AC-004, AC-011, DEC-010) Manager chat: a Writer copy runs → its
//           Settings row has the stop icon and a locked model with the hint; Stop from its sidebar row; its model is then
//           changed in Settings (runtime locked) and saved with the Save bar (no origin shown); the next message resumes it
//           on the chosen model (AGY `--model`).
//   DCP-002 (delegated-copy-model-change AC-002, AC-003, IR-002; Team root) A Team copy is stopped from its sidebar row;
//           its Team model is changed and saved; the copy lead's "+" shows the choice without a reload; the next message
//           resumes the lead on it.
//   DCP-003 (delegated-copy-model-change AC-001, AC-002; Org root) A copy is stopped from its Settings row (its Org
//           sidebar stop icon goes away); its model is changed and saved; the next message resumes it on that model.
//   DCP-004 (delegated-copy-model-change AC-005, AC-011) The delegating agent wakes the copy while the user edits: Save
//           is refused and records nothing; after a Save and a backend restart the choice is shown and the copy resumes
//           on it.
//   DCP-005 (delegated-copy-model-change REQ-001 "any member", the AC-010 scenario; Team root) One member of a Team copy,
//           after it has run, gets its own model in Settings: only its row changes; its next turn resumes its
//           conversation on that model while the coordinator keeps its own.
//   DCP-001..DCP-005 alone: pnpm -C autobyteus-web test:e2e:delegated-copy-model-change
//   DCR-001..DCR-003 (delegated-copy-restore-from-own-file AC-001..AC-004, AC-011(a)): copies of configured placements in
//           Team and Org runs restore from their own files after the slot is edited; see delegated-copy-own-file-cases.mjs.
//           Alone: pnpm -C autobyteus-web test:e2e:delegated-copy-own-file
//   SIR-001..SIR-002 (remove-skill-improvement BEH-003, AC-003, AC-004): send_message_to by run id through real tool
//           calls; an upgrade around real runs removes the feature's data once; see skill-improvement-removal-cases.mjs.
//           Alone: pnpm -C autobyteus-web test:e2e:skill-improvement-removal
//   TLU-001 (live-tool-list-updates) tools edited in the app reach the open run: card, refusal, restore; see
//           tool-list-update-cases.mjs. Alone: pnpm -C autobyteus-web test:e2e:tool-list-updates
//   AFS-001..AFS-003 (agent-settings-focused AC-001..AC-005): Settings of the focused agent on a hub, an Org and a Team; see
//           agent-settings-focused-cases.mjs. Alone: pnpm -C autobyteus-web test:e2e:agent-settings-focused
//   AFS-729 (autobyteus-729) Five stopped members in a live Team: stop the Team, preview and undo a model, keep a same-edit exception and reopen.
//   RXM-001..RXM-003 (run-expand-motion AC-001..AC-003): a live run's delegated rows in the Runs view: expand and collapse
//           frames, the DONE-row leave while expanded, the stored rows after fold, view switch and unfold; opt-in, see
//           run-expand-motion-live-cases.mjs. Alone: pnpm -C autobyteus-web test:e2e:run-expand-motion-live
//   WVC-001..WVC-004 (workspace-tree-vs-chooser AC-002, AC-005, AC-009, AC-011, AC-012): the run section's views and the chat
//           chooser's Remove; opt-in (they archive runs and remove folders), see workspace-views-chooser-cases.mjs.
//           Alone: pnpm -C autobyteus-web test:e2e:workspace-views-chooser
//   G5-001..G5-003 (autobyteus-500 G-5, AC-012): a stored model its runtime no longer offers: the Settings note on the
//           member, the RUN_MODEL_NOT_OFFERED refusal with no runtime started, and an unreadable list that starts as before;
//           see stored-model-not-offered-cases.mjs.
//   LRL-001..LRL-005 (large-runs-load-less AC-002, AC-003, AC-006): Team and Org runs load only the focused member; the
//           Team tab's live merge and reconnect; a damaged message log on desktop and phone; see
//           large-runs-load-less-cases.mjs. Alone: pnpm -C autobyteus-web test:e2e:large-runs-load-less
// Settings rows (SR-006) are the read-only member rows, collapsed until opened, with the same look as the Members list
// (`model · runtime · approval · source`, Coordinator chip, an opened Team's card then its Members, "Notes: N" on a
// collapsed Team); DLP-003 (running) and DLP-007 (stopped and running again) also read them as Settings opens them.
//   DLP-007 (AC-008, DEC-008) A copy started, the engineer's default edited in the Agents editor, a second copy: Settings
//           shows each copy's recorded values; the run is stopped and reopened from the UI; the first copy's engineer
//           then starts on Grok (its recorded value). Runs last (it edits a definition).
//
// DCP-001/002/003 also cover sidebar-stop-red-default AC-001..004 (supersedes the earlier gray-default
// visual assertion only): all five sidebar Stop variants are enabled red, hover darker red, disabled gray
// including hover. Native focus/activation and held real requests prove exact root/copy IDs, no duplicates,
// Task-open/parent survival/copy resume. Each case ends by stopping its own root and checking history.
// DCP-003 retains the Settings stop/save/resume journey before also exercising its Org sidebar copy Stop.
// Optional --ledger-file <file> appends per-case checkpoints before the next journey starts.
// Prerequisites: `pnpm -C autobyteus-server-ts build`, Google Chrome. No CLI logins.
// Usage: pnpm -C autobyteus-web test:e2e:delegated-launch-defaults [--output-dir <fresh dir>] [--cases DLP-001,DLP-003] [--keep]
// --desktop builds/owns an isolated app on macOS and selects the private backend via Node Manager.
// --skip-build requires this worktree's verified-current bundle.
// Focused SSR-001..004 cases are opt-in via test:e2e:settings-saved-model-refresh (see its case-module header).
import { desktopAdapter } from '../fixtures/settings-refresh-desktop.mjs'
import { registerSavedRefreshCases } from '../settings/settings-saved-model-refresh-cases.mjs'
import { registerDelegatedCopyOwnFileCases } from './delegated-copy-own-file-cases.mjs'
import { registerSkillImprovementRemovalCases } from '../skills/skill-improvement-removal-cases.mjs'
import { registerToolListUpdateCases } from '../mcp-and-tool-lists/tool-list-update-cases.mjs'
import { registerAgentSettingsFocusedCases } from '../settings/agent-settings-focused-cases.mjs'
import { registerLargeRunsLoadLessCases } from '../run-history/large-runs-load-less-cases.mjs'
import { registerWorkspaceViewsChooserCases } from '../workspaces/workspace-views-chooser-cases.mjs'
import { registerRunExpandMotionLiveCases } from '../run-history/run-expand-motion-live-cases.mjs'
import { registerStoredModelNotOfferedCases } from '../run-settings/stored-model-not-offered-cases.mjs'
import { agentRuntimeName } from '@autobyteus/agent-presentation-contracts'
import { spawn } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { createWriteStream, existsSync } from 'node:fs'
import fs from 'node:fs/promises'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { attachToBrowserContext, attachToProbeProcess, ownerSocketUrl, withNodeCredential } from '../fixtures/probe-node-access.mjs'
// Every node needs a credential (autobyteus-437): the probe's nodes start with its launch credential, and the probe's
// own calls and its desktop browser contexts carry it (fixtures/probe-node-access.mjs).
attachToProbeProcess()

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')
const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const webDir = path.resolve(scriptDir, '../../..')
const rootDir = path.resolve(webDir, '..')
const serverDir = path.join(rootDir, 'autobyteus-server-ts')

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i !== -1 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : fallback
}
const outDir = path.resolve(webDir, arg('output-dir', `test-results/delegated-launch-defaults-${Date.now()}`))
const desktop = process.argv.includes('--desktop')
const keep = process.argv.includes('--keep')
const ledgerFile = arg('ledger-file', null)
const checkpoint = async (id, event, detail = '') => {
  if (ledgerFile) await fs.appendFile(path.resolve(ledgerFile), `\n- ${new Date().toISOString()} ${id} ${event} ${detail}\n`)
}
const onlyCases = arg('cases', null)?.split(',') ?? null
const chrome = arg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH
  ?? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync))
const AGY = 'antigravity_cli'
const GROK = 'grok_build'
const MODEL = 'gemini-3.8-flash-low'
const ALT = 'dlc-alt-model'
const RETIRING = 'dlc-retiring-model'
const NOT_OFFERED = 'dlc-no-such-model'
const TEAM_NOT_OFFERED = 'dlc-no-such-team-model'
const GROK_MODEL = 'grok-4.7'
// Display names the probe's `agy models` answers with; rows and summaries show these.
const MODEL_LABEL = 'Gemini test'
const ALT_LABEL = 'Alt test model'
const RETIRING_LABEL = 'Retiring test model'

const evidence = { startedAt: new Date().toISOString(), cases: {}, processes: [], cleanup: [], observations: [] }
const delay = (ms) => new Promise((r) => setTimeout(r, ms))
const assert = (cond, message, details) => { if (!cond) { const e = new Error(message); e.details = details; throw e } }
const freePort = () => new Promise((resolve, reject) => {
  const s = net.createServer(); s.unref(); s.on('error', reject)
  s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)) })
})
const waitFor = async (label, fn, timeout = 90000, interval = 500) => {
  const start = Date.now()
  let last
  while (Date.now() - start < timeout) { try { const v = await fn(); if (v) return v } catch (error) { last = error } await delay(interval) }
  throw new Error(`Timed out waiting for ${label}${last ? ` (${last.message})` : ''}`)
}
const baseEnv = () => Object.fromEntries(['HOME', 'PATH', 'USER', 'LANG', 'TMPDIR', 'SHELL', 'TERM']
  .filter((k) => process.env[k] !== undefined).map((k) => [k, process.env[k]]))
const owned = []
const spawnOwned = (label, command, args, cwd, env) => {
  const log = createWriteStream(path.join(outDir, `${label}.log`), { flags: 'a' })
  const child = spawn(command, args, { cwd, env, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'] })
  child.stdout.pipe(log); child.stderr.pipe(log)
  owned.push(child); evidence.processes.push({ label, pid: child.pid })
  return child
}
const stopOwned = async (child) => {
  if (!child || child.exitCode !== null || child.signalCode) return 'already-exited'
  try { process.kill(-child.pid, 'SIGTERM') } catch { child.kill('SIGTERM') }
  const exited = await Promise.race([new Promise((r) => child.once('exit', () => r(true))), delay(15000).then(() => false)])
  if (!exited) { try { process.kill(-child.pid, 'SIGKILL') } catch { child.kill('SIGKILL') } }
  return exited ? 'SIGTERM' : 'SIGKILL'
}

let ownedRoot, dataRoot, workspace, backendUrl, frontUrl, browser, backend, backendPort, dbUrl, agyModelsFile, argvLog, agyToolLog, missingCodex
const backendEnv = {}
const gql = async (query, variables = {}) => {
  const res = await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(30000) })
  const json = await res.json()
  if (json.errors?.length) throw new Error(`GraphQL: ${JSON.stringify(json.errors).slice(0, 400)}`)
  return json.data
}
const startBackend = async (label) => {
  const child = spawnOwned(label, process.execPath, [path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot], serverDir, withNodeCredential(backendEnv))
  await waitFor(`${label} health`, async () => { assert(child.exitCode === null, `${label} exited`); return (await fetch(`${backendUrl}/rest/health`, { signal: AbortSignal.timeout(2000) })).ok }, 120000, 500)
  return child
}
/** What `agy models` offers from now on (the scripted CLI reads it on every catalog request). */
const offerAgyModels = (ids) => fs.writeFile(agyModelsFile, ids.map((id) => `${id}\t${{ [MODEL]: MODEL_LABEL, [ALT]: ALT_LABEL, [RETIRING]: RETIRING_LABEL }[id]}\n`).join(''))
/** `agy models` from now on: `normal`, `hang` (slower than the server's 8 s list budget) or `fail` (exits 1 at once). */
const setAgyModelsMode = async (mode) => {
  for (const marker of ['hang', 'fail']) await fs.rm(`${agyModelsFile}.${marker}`, { force: true })
  if (mode !== 'normal') await fs.writeFile(`${agyModelsFile}.${mode}`, '')
}
/** Each `agy models` read so far (its epoch second). */
const agyModelsReads = async () => (await fs.readFile(`${agyModelsFile}.reads`, 'utf8').catch(() => '')).trim().split('\n').filter(Boolean)
/** AGY launches of one run so far, with their `--model`. */
const agyLaunchesOf = async (runId) => (await fs.readFile(argvLog, 'utf8').catch(() => '')).trim().split('\n').filter(Boolean).map((line) => JSON.parse(line))
  .filter((entry) => entry.cwd.includes(`/${runId}/`)).map((entry) => entry.argv.includes('--model') ? entry.argv[entry.argv.indexOf('--model') + 1] : null)
/** AGY launches of one run so far: `[--model, --conversation]` (a fresh launch has no conversation flag). */
const agyLaunchDetailsOf = async (runId) => (await fs.readFile(argvLog, 'utf8').catch(() => '')).trim().split('\n').filter(Boolean).map((line) => JSON.parse(line))
  .filter((entry) => entry.cwd.includes(`/${runId}/`)).map((entry) => [
    entry.argv.includes('--model') ? entry.argv[entry.argv.indexOf('--model') + 1] : null,
    entry.argv.includes('--conversation') ? entry.argv[entry.argv.indexOf('--conversation') + 1] : null])
const segment = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
const callTool = (name, args) => `CALL_TOOL:${JSON.stringify({ name, arguments: args })}`
const objectsIn = (value) => Array.isArray(value) ? value.flatMap(objectsIn) : value && typeof value === 'object' ? [value, ...Object.values(value).flatMap(objectsIn)] : []
const pick = (record, camel) => record?.[camel] ?? record?.[camel.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)]
const lc = (c) => ({ runtime: pick(c, 'runtimeKind'), model: pick(c, 'llmModelIdentifier') })

// ---------------------------------------------------------------------------------------------
// Fixtures: definitions through the product's GraphQL API.
const ids = {}
const names = {}
const seed = async () => {
  const agent = async (key, defaultLaunchConfig = null) => {
    names[key] = `${key[0].toUpperCase()}${key.slice(1)} ${randomUUID().slice(0, 4)}`
    ids[key] = (await gql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}', { input: {
      name: names[key], description: `${key}.`, instructions: 'Follow the request.', toolNames: [], ...(defaultLaunchConfig ? { defaultLaunchConfig } : {}) } })).createAgentDefinition.id
  }
  await agent('manager'); await agent('lead'); await agent('worker'); await agent('plain')
  await agent('engineer', { runtimeKind: GROK, llmModelIdentifier: GROK_MODEL })
  await agent('reviewer', { runtimeKind: AGY, llmModelIdentifier: ALT })
  await agent('writer', { runtimeKind: AGY, llmModelIdentifier: ALT })
  await agent('offline', { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.5' })
  await agent('unoffered', { runtimeKind: AGY, llmModelIdentifier: NOT_OFFERED })
  // An invalid value of a declared setting (a setting the model does not declare is left out, not refused: SR-004).
  await agent('badsettings', { runtimeKind: GROK, llmModelIdentifier: GROK_MODEL, llmConfig: { reasoning_effort: 'ultra' } })
  await agent('incomplete', { runtimeKind: AGY })
  const team = async (key, members, coordinator, defaultLaunchConfig = null) => {
    names[key] = `${key[0].toUpperCase()}${key.slice(1)} Team ${randomUUID().slice(0, 4)}`
    ids[key] = (await gql('mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}', { input: {
      name: names[key], description: `${key}.`, instructions: 'Work together.', coordinatorMemberName: coordinator, handoffs: [],
      ...(defaultLaunchConfig ? { defaultLaunchConfig } : {}),
      nodes: Object.entries(members).map(([memberName, ref]) => ({ memberName, ref: ids[ref], refScope: 'SHARED' })) } })).createAgentTeamDefinition.id
  }
  await team('build', { lead: 'lead', engineer: 'engineer', reviewer: 'reviewer', unoffered: 'unoffered' }, 'lead')
  await team('pair', { lead: 'lead', engineer: 'engineer', unoffered: 'unoffered' }, 'lead', { runtimeKind: AGY, llmModelIdentifier: ALT })
  await team('squad', { lead: 'lead', engineer: 'engineer', reviewer: 'reviewer', offline: 'offline', unoffered: 'unoffered',
    badsettings: 'badsettings', incomplete: 'incomplete' }, 'lead', { runtimeKind: AGY, llmModelIdentifier: TEAM_NOT_OFFERED })
  await team('home', { manager: 'manager', worker: 'worker' }, 'manager')
  const org = async (key, members, defaultLaunchConfig) => {
    names[key] = `${key[0].toUpperCase()}${key.slice(1)} Org ${randomUUID().slice(0, 4)}`
    ids[key] = (await gql('mutation($input:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$input){id}}', { input: {
      name: names[key], description: `${key}.`, instructions: 'Plan.', handoffs: [], members, ...(defaultLaunchConfig ? { defaultLaunchConfig } : {}) } })).createAgentOrgDefinition.id
  }
  await org('launchOrg', [{ memberName: 'writer', ref: ids.writer, refType: 'AGENT', refScope: 'SHARED' },
    { memberName: 'pair', ref: ids.pair, refType: 'AGENT_TEAM', refScope: 'SHARED' }], { runtimeKind: AGY, llmModelIdentifier: MODEL })
  await org('hostOrg', [{ memberName: 'manager', ref: ids.manager, refType: 'AGENT', refScope: 'SHARED' }], null)
}
const address = (key) => `/${segment(names[key])}`
/** The `launch_notes` sentence of the server's notes renderer for one skipped layer. */
// Launch notes name runtimes by their display names (autobyteus-320: one list, the contract's agentRuntimeName); kinds stay in launch values.
/** FU-030: the product's reason for a model the runtime does not offer. Base said "The model '<m>' is not available on <runtime>.";
 * the outcome (the fallback or the refusal) is unchanged, so only the wording is followed here. */
const unofferedReason = (model) => `'${model}' is no longer offered by ${agentRuntimeName(AGY)}.`
const noteText = ({ name, layer, runtime, model, detail, runsOn, origin, team = false }) => detail.includes(' is no longer offered by ')
  // FU-030 (autobyteus-500): a model its runtime no longer offers: what happened, what runs instead, what to do.
  ? `${name}: ${detail.replace(/\.$/, '')}, so ${team ? 'its members without their own default run on' : 'it runs on'} ${runsOn} (${origin}). Choose another model in ${name}'s settings to change it.`
  : `${name}: its ${layer} default ${runtime ? agentRuntimeName(runtime) : '(no runtime)'} / `
  + `${model ?? '(no model)'} could not be used (${detail.replace(/\.$/, '')}); ${team ? 'its members without their own default run on' : 'it runs on'} ${runsOn} (${origin}).`
const squadNotes = () => {
  const runsOn = `${agentRuntimeName(AGY)} / ${MODEL}`
  const inherited = 'inherited from the run'
  return [
    noteText({ name: names.squad, layer: 'team', runtime: AGY, model: TEAM_NOT_OFFERED, detail: unofferedReason(TEAM_NOT_OFFERED), runsOn, origin: inherited, team: true }),
    noteText({ name: 'offline', layer: 'agent', runtime: 'codex_app_server', model: 'gpt-5.5', detail: `Codex App Server command '${missingCodex}' is not available.`, runsOn, origin: inherited }),
    noteText({ name: 'unoffered', layer: 'agent', runtime: AGY, model: NOT_OFFERED, detail: unofferedReason(NOT_OFFERED), runsOn, origin: inherited }),
    noteText({ name: 'badsettings', layer: 'agent', runtime: GROK, model: GROK_MODEL, detail: 'Its model settings are invalid: Value is not one of the supported options.', runsOn, origin: inherited }),
    noteText({ name: 'incomplete', layer: 'agent', runtime: AGY, model: null, detail: 'It names no model.', runsOn, origin: inherited }),
  ]
}

// ---------------------------------------------------------------------------------------------
// Server reads (assertion readback only; every action goes through the UI)
/**
 * autobyteus-461 SR-084: a run's delegated runs are its tree's rows (`runTree`), built by the server; a run's view carries
 * its own parts only. `agentTree`/`hostTeamTree`/`orgRunTree` read an Agent, Team or Org run's tree.
 */
const runTreeOf = async (kind, runId) => (await gql('query($k:String!,$r:String!){runTree(kind:$k,runId:$r)}', { k: kind, r: runId })).runTree
const agentTree = (runId) => runTreeOf('agent', runId)
const hostTeamTree = (teamRunId) => runTreeOf('agent_team', teamRunId)
const orgRunTree = (orgRunId) => runTreeOf('agent_org', orgRunId)
/** autobyteus-461 rule 2 / SR-064: a delegated agent run's saved launch is its own run's. */
const ownAgentLaunch = async (runId) => (await gql('query($id:String!){getAgentRunResumeConfig(runId:$id){metadataConfig{llmModelIdentifier runtimeKind}}}', { id: runId })).getAgentRunResumeConfig?.metadataConfig ?? null
const teamTree = async (teamRunId) => (await gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}', { id: teamRunId })).getTeamRunResumeConfig.executionTree
const orgTree = async (orgRunId) => (await gql('query($id:String!){getAgentOrgRootHistory(orgRunId:$id){org}}', { id: orgRunId })).getAgentOrgRootHistory.org
/** A run's delegated Team copies at an address, from its tree's rows: each with its team run and its members. */
const teamCopies = (tree, key) => (tree?.rows ?? []).filter((row) => row.kind === 'team' && row.parentKey !== null && row.address === address(key))
  .map((team) => ({ address: team.address, teamRunId: team.openTarget?.runId ?? null, row: team,
    members: tree.rows.filter((m) => m.parentKey === team.key && m.kind === 'team_member').map((m) => ({ address: m.address, agentRunId: m.openTarget?.agentRunId ?? null, launch: m.launch ?? null })) }))
const membersOf = (copy) => Object.fromEntries(copy.members.map((m) => [String(m.address).split('/').pop(), pick(m, 'agentRunId')]))
const teamRunIds = async (teamDefinitionId) => {
  const h = await gql('{ listWorkspaceRunHistory(limitPerAgent: 50) { teamDefinitions { teamDefinitionId runs { teamRunId } } } }')
  return h.listWorkspaceRunHistory.flatMap((w) => w.teamDefinitions).filter((t) => t.teamDefinitionId === teamDefinitionId).flatMap((t) => t.runs.map((x) => x.teamRunId))
}

// ---------------------------------------------------------------------------------------------
// Page helpers (the product's data-test attributes)
const sel = (t) => `[data-test="${t}"]`
const MODEL_ROW = 'button[role="menuitemradio"][data-test^="chat-model-option-"]'
const settle = async (page, ms = 600) => { await delay(ms); await page.waitForLoadState('domcontentloaded').catch(() => {}) }
const shot = async (page, name, width) => {
  const before = page.viewportSize()
  if (width) { await page.setViewportSize({ width, height: width < 600 ? 844 : 900 }); await delay(700) }
  await page.screenshot({ path: path.join(outDir, `${name}.png`) })
  if (width) { await page.setViewportSize(before); await delay(400) }
}
const chooseModel = async (page, scope, runtimeKind, model) => {
  await scope.locator(sel('chat-model-trigger')).first().click()
  await page.locator(sel('chat-model-menu')).first().waitFor()
  await waitFor(`${runtimeKind} model list`, async () => {
    if (await page.locator(sel(`chat-model-list-${runtimeKind}`)).isVisible().catch(() => false)) return true
    await page.locator(sel(`chat-runtime-${runtimeKind}`)).hover(); await delay(300)
    if (!(await page.locator(sel(`chat-model-list-${runtimeKind}`)).isVisible().catch(() => false))) await page.locator(sel(`chat-runtime-${runtimeKind}`)).click()
    await delay(700)
    return page.locator(sel(`chat-model-list-${runtimeKind}`)).isVisible().catch(() => false)
  }, 120000, 500)
  const row = page.locator(sel(`chat-model-list-${runtimeKind}`)).locator(`${MODEL_ROW}${sel(`chat-model-option-${model}`)}`).first()
  await row.waitFor({ timeout: 60000 })
  const runtimeRow = await page.locator(sel(`chat-runtime-${runtimeKind}`)).boundingBox({ timeout: 1000 }).catch(() => null)
  const flyoutBox = await page.locator(sel(`chat-model-list-${runtimeKind}`)).boundingBox({ timeout: 1000 }).catch(() => null)
  if (runtimeRow && flyoutBox && flyoutBox.x > runtimeRow.x) await page.mouse.move(flyoutBox.x + 12, Math.min(Math.max(runtimeRow.y + runtimeRow.height / 2, flyoutBox.y + 6), flyoutBox.y + flyoutBox.height - 6), { steps: 5 })
  await row.click()
  await settle(page, 500)
}
const openDrawer = async (page) => {
  await page.locator(sel('run-members-open')).click()
  const drawer = page.locator(sel('run-member-settings-drawer')); await drawer.waitFor(); await delay(500)
  return drawer
}
const closeDrawer = async (drawer) => { await drawer.locator(sel('run-member-settings-done')).click(); await delay(500) }
const memberRow = (root, addr) => root.locator(sel(`run-member-${addr}`)).first()
const openMember = async (root, addr) => {
  const row = memberRow(root, addr)
  const toggle = row.locator(sel('run-member-toggle')).first()
  if (await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click()
  await row.locator(sel('run-member-detail')).first().waitFor(); await delay(300)
  return row
}
const rowState = async (root, addr) => {
  const row = memberRow(root, addr)
  return {
    customized: await row.getAttribute('data-customized'),
    summary: (await row.locator(sel('run-member-summary')).first().innerText()).replace(/\s+/g, ' '),
    note: await row.locator(sel('run-member-launch-note')).first().innerText({ timeout: 1000 }).catch(() => null),
  }
}
/** Agents / Agent Teams page → Run on the named card → a fresh New chat. */
const newChatFor = async (page, route, name) => {
  await page.goto(`${frontUrl}${route}`, { waitUntil: 'domcontentloaded' }); await settle(page, 1500)
  const card = page.locator('main').getByText(name, { exact: true }).first()
  await card.waitFor({ timeout: 120000 })
  await card.locator('xpath=ancestor::*[.//button[normalize-space()="Run"]][1]').getByRole('button', { name: 'Run', exact: true }).first().click()
  await page.locator(sel('chat-new')).waitFor({ timeout: 120000 }); await settle(page, 2500)
}
// Quotes in agent text are rendered typographically; compare on straight quotes.
const normalized = (text) => text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
// Every main region (the conversation, and side panels such as Team messages that open beside it); only the
// conversation carries the scripted agent's `CALLED:` answers.
const conversationText = async (page) => normalized((await page.locator('main').allInnerTexts()).join('\n'))
const calledCount = async (page) => (await conversationText(page)).split('CALLED:').length - 1
/** Types into the visible composer and sends with Enter (the product's submit key). */
const typeAndSend = async (page, text) => {
  // New chat uses the chat composer; a run's conversation has its own composer: the visible message textarea either way.
  const input = page.locator('main textarea:visible').last()
  await input.waitFor({ timeout: 60000 }); await input.click(); await input.fill(text); await delay(200)
  await input.press('Enter')
}
/** The user types a tool instruction for the scripted agent; returns the conversation text of its `CALLED:` answer. */
const callFromComposer = async (page, label, tool, args) => {
  const before = await calledCount(page)
  await typeAndSend(page, callTool(tool, args))
  await waitFor(`${label}: tool result in the conversation`, async () => (await calledCount(page)) > before, 120000, 1000)
  const text = await conversationText(page)
  const parts = text.split('CALLED:')
  return parts[before + 1] ?? ''
}
/** Opens the conversation of an agent in the sidebar tree (a copy member, collaborator or helper) by its run ID. */
const openSidebarAgent = async (page, agentRunId) => {
  const row = page.locator(`${sel('workspace-team-transient-execution-row')}[data-agent-run-id="${agentRunId}"]`).first()
  await waitFor(`sidebar row ${agentRunId}`, async () => {
    if (await row.isVisible().catch(() => false)) return true
    for (const toggle of await page.locator(`${sel('workspace-team-transient-disclosure')}`).all()) {
      const holder = toggle.locator('xpath=ancestor::*[@aria-expanded][1]')
      if (await holder.getAttribute('aria-expanded').catch(() => null) === 'false') await toggle.click().catch(() => {})
    }
    await expandWorkspaces(page)
    return row.isVisible().catch(() => false)
  }, 60000, 1500)
  await row.click(); await settle(page, 2500)
}
const expandWorkspaces = async (page) => {
  const folders = page.locator(sel('workspace-row'))
  for (let i = 0; i < await folders.count(); i += 1) {
    const row = folders.nth(i)
    const expandable = row.locator('xpath=ancestor-or-self::*[@aria-expanded][1]')
    if (await expandable.count() && await expandable.getAttribute('aria-expanded') === 'false') { await row.click(); await delay(500) }
  }
}
const openAgentRun = async (page, runId) => {
  await page.goto(`${frontUrl}/chat?id=${runId}`, { waitUntil: 'domcontentloaded' })
  await page.locator('[data-testid="agent-workspace-surface"]').waitFor({ timeout: 120000 }); await settle(page, 2500)
}
const openTeamRun = async (page, teamRunId, teamDefinitionId) => {
  await page.goto(`${frontUrl}/workspace`, { waitUntil: 'domcontentloaded' }); await settle(page, 2500)
  const teamRow = page.locator(sel(`workspace-team-row-${teamRunId}`))
  await waitFor('team run row', async () => {
    if (await teamRow.isVisible().catch(() => false)) return true
    await expandWorkspaces(page)
    // The Team is listed once per workspace its runs use (the UI's runs in Temp Workspace, a GraphQL-created run in the
    // probe's workspace): every collapsed one is expanded, not only the first (autobyteus-705 G5-001, 697 FU-003).
    const definitionRows = page.locator(sel(`workspace-team-definition-row-${teamDefinitionId}`))
    for (let i = 0; i < await definitionRows.count(); i += 1) {
      const definitionRow = definitionRows.nth(i)
      if (await definitionRow.isVisible().catch(() => false) && await definitionRow.getAttribute('aria-expanded') !== 'true') await definitionRow.click()
    }
    return false
  }, 60000, 1500)
  await teamRow.click(); await settle(page, 2500)
  // Selection may toggle a previously expanded persisted row closed. Explicitly expose its children.
  if (await teamRow.getAttribute('aria-expanded') === 'false') {
    await teamRow.locator('xpath=..').locator(sel('workspace-team-run-disclosure')).click(); await settle(page, 800)
  }
}
const openSettings = async (page) => {
  await page.locator(sel('workspace-header-edit-config')).click()
  const view = page.locator(sel('existing-run-settings')); await view.waitFor({ timeout: 60000 }); await settle(page, 2000)
  return view
}
const backToConversation = async (page) => {
  const back = page.locator(`${sel('run-config-back-to-events')}, ${sel('agent-org-config-back-to-events')}`).first()
  if (await back.isVisible().catch(() => false)) { await back.click(); await settle(page, 1200) }
}
// autobyteus-366: Settings show the focused agent. A copy (or a Team copy's member) is reached by focusing it in the left tree;
// a Team copy's own settings and its members are its group view ("Team settings").
const subjectCard = (page) => page.locator(sel('existing-run-subject-card'))
const settingsOpen = (page) => page.locator(sel('existing-run-settings')).isVisible().catch(() => false)
const treeAgentRow = (page, id) => page.locator([`${sel('workspace-team-transient-execution-row')}[data-agent-run-id="${id}"]`,
  sel(`agent-org-agent-row-${id}`)].join(', ')).first()
/** Opens every closed copy, Org run and task team in the left tree (never a placed team's row: that changes the focus). */
const expandTree = async (page) => {
  for (const toggle of await page.locator(sel('workspace-team-transient-disclosure')).all()) {
    const holder = toggle.locator('xpath=ancestor::*[@aria-expanded][1]')
    if (await holder.getAttribute('aria-expanded').catch(() => null) === 'false') await toggle.click().catch(() => {})
  }
  for (const toggle of await page.locator('[data-test^="agent-org-run-disclosure-"]').all()) {
    if (await toggle.getAttribute('aria-expanded').catch(() => null) === 'false') await toggle.click().catch(() => {})
  }
  await expandWorkspaces(page)
}
const focusAgent = async (page, id) => {
  const row = treeAgentRow(page, id)
  await waitFor(`tree row ${id}`, async () => {
    if (await row.isVisible().catch(() => false)) return true
    await expandTree(page)
    return row.isVisible().catch(() => false)
  }, 60000, 1500)
  await row.click(); await settle(page, 1500)
}
/** Focuses an agent with Settings open and returns its card; with `group`, the card of its group (a Team copy) instead. */
const focusedCard = async (page, id, { group = false } = {}) => {
  await focusAgent(page, id)
  if (!(await settingsOpen(page))) await openSettings(page)
  await waitFor(`Settings of ${id}`, async () => (await subjectCard(page).isVisible().catch(() => false))
    || (await page.locator(sel('existing-run-root-card')).isVisible().catch(() => false)), 30000, 300)
  const pressed = await page.locator(sel('run-settings-switch-group')).getAttribute('aria-pressed', { timeout: 1000 }).catch(() => null)
  if (group && pressed === 'false') { await page.locator(sel('run-settings-switch-group')).click(); await settle(page, 600) }
  if (!group && pressed === 'true') { await page.locator(sel('run-settings-switch-agent')).click(); await settle(page, 600) }
  return subjectCard(page)
}
/** A row of the group view (a run's member, or a Team copy's), by its key. */
const groupRow = (page, key) => page.locator(`${sel('existing-run-settings')} ${sel(`run-member-${key}`)}`).first()
/** A card's one-line summary, as its row in a list read it: `model runtime · approval · source`. */
const cardSummary = (card) => card.evaluate((el) => {
  const value = (field) => {
    const node = el.querySelector(`[data-test="run-setting-${field}"]`)
    if (!node) return ''
    const label = node.firstElementChild?.textContent?.replace(/\s+/g, ' ').trim() ?? ''
    return node.textContent.replace(/\s+/g, ' ').trim().replace(label, '').replace(/\bReset\b/g, '').trim()
  }
  return [value('model'), value('approval'), el.querySelector('[data-test="run-subject-source"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '']
    .filter(Boolean).join(' · ')
})
/** The facts of one card or row (summary, source, notes, locks, controls). */
const rowFacts = (handle, extra) => handle.evaluate((el, extra) => {
  const own = (selector) => [...el.querySelectorAll(selector)].filter((node) => node.closest('[data-source], [data-test="existing-run-subject-card"]') === el)
  return { ...extra,
    source: el.getAttribute('data-source'),
    launch: extra.launch ?? own('[data-test="run-member-summary"]')[0]?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    fallbacks: own('[data-test="run-member-launch-note"]').map((node) => node.textContent.replace(/\s+/g, ' ').trim()),
    coordinator: extra.coordinator ?? own('span').some((node) => node.textContent.trim() === 'Coordinator'),
    card: own('[data-test^="run-settings-card"]').length > 0,
    locked: own('[data-test="run-setting-model"] [data-test="run-setting-locked"]').length > 0,
    controls: own('[data-test="run-member-reset"], [data-test="run-setting-reset"], [data-test="chat-model-trigger"], input, select').length,
    expanded: true }
}, extra)
/**
 * The settings of a root's copies, read the way the user reaches them (autobyteus-366): each copy focused in the left tree
 * and read from its card; a Team copy from its group view (its card, then its members' rows, opened). `root`: the run whose
 * copies to read (`{ kind: 'agent' | 'team' | 'org', id }`). Rows keep the shape the list gave: test (address), member, source,
 * badge, launch, fallbacks, coordinator, card, membersHeading, locked, controls.
 */
const delegatedRows = async (page, root) => {
  // The agent focused before the walk is focused again after it (its Settings, its composer, its run's stop).
  const before = await page.evaluate(() => {
    const target = document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$pinia._s.get('activeContext')?.activeWorkspaceTarget
    return target ? { browse: target.browse ? { ...target.browse } : null, runId: target.context?.state?.runId ?? null } : null
  })
  await expandTree(page); await expandTree(page)
  // An Org tree's delegated Team row is not a transient row; its members' team address comes from the Org's run tree
  // (SR-084): the delegated team row and the member rows under it.
  const orgRows = root.kind === 'org' ? ((await orgRunTree(root.id))?.rows ?? []) : []
  const addressById = Object.fromEntries(orgRows.filter((x) => x.openTarget?.agentRunId && typeof x.address === 'string' && x.kind !== 'team')
    .map((x) => [x.openTarget.agentRunId, x.address]))
  const teamAddressByMember = Object.fromEntries(orgRows.filter((x) => x.kind === 'team_member' && x.parentKey)
    .map((m) => [m.openTarget?.agentRunId, orgRows.find((t) => t.key === m.parentKey && t.kind === 'team')?.address ?? null]).filter(([, a]) => a))
  const targets = await page.evaluate(([kind, id]) => {
    const scope = kind === 'agent' ? document.querySelector(`[data-test="workspace-agent-run-task-tree"][data-run-id="${id}"]`)
      : kind === 'org' ? document.querySelector(`[data-test="agent-org-run-children-${id}"]`) : document
    // autobyteus-461 TC-12: a team copy's members are addressed from the team's own root (`/lead`); the team's delegation
    // address is its own row's, the nearest team row above a member row in the tree (by depth).
    const all = [...(scope?.querySelectorAll('[data-test="workspace-team-transient-execution-row"]') ?? [])]
      .filter((el) => kind !== 'team' || el.dataset.teamRunId === id)
    const teamAbove = []
    const out = []
    for (const el of all) {
      const depth = Number(el.dataset.treeDepth ?? 0)
      while (teamAbove.length && teamAbove.at(-1).depth >= depth) teamAbove.pop()
      if (el.dataset.nodeKind === 'agent_team' && !el.dataset.agentRunId) { teamAbove.push({ depth, address: el.dataset.memberAddress ?? null }); continue }
      if (!el.dataset.agentRunId) continue
      out.push({ id: el.dataset.agentRunId, address: el.dataset.memberAddress ?? null,
        teamAddress: teamAbove.at(-1)?.address ?? null })
    }
    return out
  }, [root.kind, root.id])
  const rows = [], covered = new Set()
  for (const target of targets) {
    if (covered.has(target.id)) continue
    covered.add(target.id)
    const card = await focusedCard(page, target.id)
    const switchLabel = (await page.locator(sel('run-settings-switch-group')).textContent({ timeout: 1000 }).catch(() => null))?.trim() ?? null
    if (switchLabel === 'Team settings') {
      // A Team copy's member: the copy's own settings and its members are its group view.
      const team = await focusedCard(page, target.id, { group: true })
      const section = page.locator(sel('existing-run-settings'))
      for (let round = 0; round < 6; round += 1) {
        const closed = section.locator(`[data-source] ${sel('run-member-toggle')}[aria-expanded="false"]`)
        const count = await closed.count()
        if (!count) break
        for (let i = 0; i < count; i += 1) { await closed.first().click(); await delay(150) }
      }
      const memberRows = await section.locator(`[data-source][data-test^="run-member-"]`).elementHandles()
      const members = []
      // The probe labels a member under its team copy's delegation address (base's addressing), so the checks below read the
      // same; the product addresses it from the team's own root (TC-12).
      const copyAddress = target.teamAddress ?? teamAddressByMember[target.id] ?? null
      const label = (own) => copyAddress && !own.startsWith(`${copyAddress}/`) ? `${copyAddress}${own}` : own
      for (const handle of memberRows) {
        const key = (await handle.getAttribute('data-test')).replace('run-member-', '')
        // SR-084 step 2f: a delegated run's row is keyed by its tree row key (`team_member:<team>:<agent>`, `agent:<id>`), a
        // run's own member by its address; the row's title is the member's name (its own-team address, TC-12).
        const name = await handle.$eval('[data-test="run-member-toggle"]', (n) => n.getAttribute('title')).catch(() => null)
        const own = key.startsWith('/') ? key : `/${name}`
        members.push(await rowFacts(handle, { test: label(own), member: true,
          badge: await handle.$eval('[data-test="run-member-badge"]', (n) => n.textContent.trim()).catch(() => null) }))
        if (!key.startsWith('/')) covered.add(key.split(':').at(-1))
      }
      const teamAddress = copyAddress ?? (members[0]?.test.split('/').slice(0, -1).join('/') || target.address)
      rows.push(await rowFacts(await team.elementHandle(), { test: teamAddress, member: false, badge: 'Delegated copy',
        launch: await cardSummary(team), coordinator: false, membersHeading: members.length > 0 }))
      rows.push(...members)
      continue
    }
    rows.push(await rowFacts(await card.elementHandle(), { test: target.address ?? addressById[target.id] ?? null, member: false,
      badge: (await page.locator(`${sel('run-subject-details')} ${sel('run-member-badge')}`).textContent({ timeout: 1000 }).catch(() => null))?.trim() ?? null,
      launch: await cardSummary(card), membersHeading: false }))
  }
  if (before?.runId) {
    const back = before.browse?.kind === 'teamMember'
      ? page.locator(sel(`workspace-team-member-${before.browse.teamRunId}-${before.browse.memberAddress}`)).first()
      : page.locator(`${sel('workspace-agent-run-row')}[data-run-id="${before.runId}"], ${sel(`agent-org-agent-row-${before.runId}`)}`).first()
    if (await back.isVisible().catch(() => false)) { await back.click(); await settle(page, 1500) } else await focusAgent(page, before.runId).catch(() => {})
  }
  return rows
}
const rowsAt = (rows, addr) => rows.filter((row) => row.test === addr)
/** The Squad copy rows (AC-010, AC-005): the Team, its seven members, their sources and notes. */
const assertSquadRows = (rows, label) => {
  const squad = address('squad')
  const team = rowsAt(rows, squad).find((row) => !row.member && row.badge === 'Delegated copy')
  assert(team && team.source === 'inherited' && team.fallbacks.length === 1 && team.fallbacks[0].includes(TEAM_NOT_OFFERED)
    // FU-030 (autobyteus-500, DLP-004): the row says what was not used and why: "… was not used: '<m>' is no longer offered by <runtime>."
    && team.fallbacks[0].includes(`was not used: '${TEAM_NOT_OFFERED}' is no longer offered by ${agentRuntimeName(AGY)}.`)
    && team.launch.includes(MODEL_LABEL), `${label}: Squad Team row`, { team, rows })
  const member = (name) => rowsAt(rows, `${squad}/${name}`).find((row) => row.member)
  const m = Object.fromEntries(['lead', 'engineer', 'reviewer', 'offline', 'unoffered', 'badsettings', 'incomplete'].map((name) => [name, member(name)]))
  assert(Object.values(m).every(Boolean), `${label}: Squad member rows`, { m, rows })
  // SR-006: the same look as the Members list: `model · runtime · approval · source`, the Coordinator chip on the copy's
  // coordinator, an opened Team shows its read-only card and then its Members, and each opened agent its card.
  assert(team.card && team.membersHeading, `${label}: opened Squad shows its card and its Members`, team)
  assert(m.lead.coordinator && Object.entries(m).every(([name, row]) => name === 'lead' || !row.coordinator), `${label}: Coordinator chip on the copy's lead only`, m)
  assert(Object.values(m).every((row) => /Auto-approve/.test(row.launch) && row.card), `${label}: member summaries carry the approval and open to a card`, m)
  assert(/Agent default$/.test(m.engineer.launch) && /Inherited from the run$/.test(m.lead.launch), `${label}: summaries end with the source label`, { engineer: m.engineer.launch, lead: m.lead.launch })
  assert(m.engineer.source === 'agent_default' && /grok/i.test(m.engineer.launch) && m.engineer.fallbacks.length === 0, `${label}: engineer row (Grok, agent default)`, m.engineer)
  assert(m.reviewer.source === 'agent_default' && m.reviewer.launch.includes(ALT_LABEL) && m.reviewer.fallbacks.length === 0, `${label}: reviewer row (ALT, agent default)`, m.reviewer)
  // A member without its own default shows its Team's source (DS-005); the Team's skipped default is noted once, on the Team row (SR-006).
  assert(m.lead.source === 'inherited' && m.lead.launch.includes(MODEL_LABEL) && m.lead.fallbacks.length === 0, `${label}: lead row (the Team's source, no repeated note)`, m.lead)
  const own = (row, pattern) => row.source === 'inherited' && row.launch.includes(MODEL_LABEL) && row.fallbacks.length === 1 && pattern.test(row.fallbacks[0])
  assert(own(m.offline, /gpt-5\.5.*is not available/), `${label}: offline row (Codex unavailable)`, m.offline)
  // FU-030 (autobyteus-500, DLP-004): "… was not used: '<m>' is no longer offered by <runtime>."
  assert(own(m.unoffered, new RegExp(`was not used: '${NOT_OFFERED}' is no longer offered by ${agentRuntimeName(AGY)}\\.`)), `${label}: unoffered row (model not offered)`, m.unoffered)
  assert(own(m.badsettings, /settings are invalid/), `${label}: badsettings row (settings invalid)`, m.badsettings)
  assert(own(m.incomplete, /names no model/), `${label}: incomplete row (incomplete default)`, m.incomplete)
}
const assertPairCopyRows = (rows, label) => {
  const pair = address('pair')
  const team = rowsAt(rows, pair).find((row) => !row.member && row.badge === 'Delegated copy')
  assert(team && team.source === 'team_default' && team.launch.includes(ALT_LABEL) && team.fallbacks.length === 0, `${label}: Pair delegated Team row`, { team, rows })
  const engineer = rowsAt(rows, `${pair}/engineer`).find((row) => row.source === 'agent_default')
  const unoffered = rowsAt(rows, `${pair}/unoffered`).find((row) => row.source === 'team_default')
  assert(engineer && /grok/i.test(engineer.launch), `${label}: Pair engineer row`, engineer)
  assert(unoffered && unoffered.launch.includes(ALT_LABEL) && unoffered.fallbacks.length === 1 && unoffered.fallbacks[0].includes(NOT_OFFERED), `${label}: Pair unoffered row`, unoffered)
}

// ---------------------------------------------------------------------------------------------
const cases = []
/** Values one case leaves for a later one (`--cases` with a later case alone skips those checks). */
const state = {}
const defineCase = (id, title, fn) => cases.push({ id, title, fn })

defineCase('DLP-001', 'AC-011/AC-013: New chat for a Team seeds members from their defaults; root changes keep seeded rows; member change and reset; Run launches what is shown', async (page) => {
  const r = {}
  await newChatFor(page, '/agent-teams', names.build)
  const composer = page.locator(sel('chat-composer'))
  await chooseModel(page, composer, AGY, MODEL)
  let drawer = await openDrawer(page)
  await waitFor('engineer seeded', async () => (await rowState(drawer, '/engineer')).customized === 'true', 60000)
  r.seeded = { lead: await rowState(drawer, '/lead'), engineer: await rowState(drawer, '/engineer'), reviewer: await rowState(drawer, '/reviewer'), unoffered: await rowState(drawer, '/unoffered') }
  assert(r.seeded.engineer.customized === 'true' && /grok/i.test(r.seeded.engineer.summary), 'engineer seeded from its Grok default', r.seeded)
  assert(r.seeded.reviewer.customized === 'true' && r.seeded.reviewer.summary.includes(ALT_LABEL), 'reviewer seeded from its ALT default', r.seeded)
  assert(r.seeded.lead.customized === 'false' && r.seeded.lead.summary.includes(MODEL_LABEL) && r.seeded.lead.note === null, 'lead (no default) follows the root', r.seeded)
  assert(r.seeded.unoffered.customized === 'false' && r.seeded.unoffered.note?.includes(NOT_OFFERED), 'unusable default: follows the root with a note', r.seeded)
  await shot(page, 'DLP-001-new-chat-team-seeded-880', 880)
  await shot(page, 'DLP-001-new-chat-team-seeded-390', 390)
  await closeDrawer(drawer)
  // AR-003: the root set to the reviewer's own model and back; the pinned reviewer keeps its own value.
  await chooseModel(page, composer, AGY, ALT)
  await chooseModel(page, composer, AGY, MODEL)
  drawer = await openDrawer(page)
  r.afterRootChanges = { lead: await rowState(drawer, '/lead'), engineer: await rowState(drawer, '/engineer'), reviewer: await rowState(drawer, '/reviewer') }
  assert(r.afterRootChanges.reviewer.customized === 'true' && r.afterRootChanges.reviewer.summary.includes(ALT_LABEL) && r.afterRootChanges.engineer.customized === 'true'
    && /grok/i.test(r.afterRootChanges.engineer.summary) && r.afterRootChanges.lead.customized === 'false' && r.afterRootChanges.lead.summary.includes(MODEL_LABEL), 'seeded rows kept through root changes', r.afterRootChanges)
  const lead = await openMember(drawer, '/lead')
  await chooseModel(page, lead, AGY, ALT)
  await memberRow(drawer, '/reviewer').locator(sel('run-member-reset')).first().click(); await delay(600)
  r.afterEdits = { lead: await rowState(drawer, '/lead'), reviewer: await rowState(drawer, '/reviewer'), engineer: await rowState(drawer, '/engineer') }
  assert(r.afterEdits.lead.customized === 'true' && r.afterEdits.lead.summary.includes(ALT_LABEL) && r.afterEdits.reviewer.customized === 'false'
    && r.afterEdits.reviewer.summary.includes(MODEL_LABEL) && r.afterEdits.engineer.customized === 'true', 'member change and reset', r.afterEdits)
  await closeDrawer(drawer)
  const before = new Set(await teamRunIds(ids.build))
  await typeAndSend(page, 'Start the work.')
  await page.waitForURL(/\/workspace/, { timeout: 180000 })
  r.teamRunId = await waitFor('new team run', async () => (await teamRunIds(ids.build)).find((id) => !before.has(id)), 60000)
  state.buildRunId = r.teamRunId
  const tree = await teamTree(r.teamRunId)
  r.members = Object.fromEntries((tree.root_team.members ?? []).map((m) => [m.address, lc(m.launch_configuration ?? m.launchConfiguration)]))
  const want = { '/lead': { runtime: AGY, model: ALT }, '/engineer': { runtime: GROK, model: GROK_MODEL }, '/reviewer': { runtime: AGY, model: MODEL }, '/unoffered': { runtime: AGY, model: MODEL } }
  assert(JSON.stringify(Object.fromEntries(Object.keys(want).map((k) => [k, r.members[k]]))) === JSON.stringify(want), 'launched team run is not what the form showed', { got: r.members, want })
  return r
})

defineCase('DLP-002', 'AC-012: Org launch page seeds the placed team from its team default and agents from their agent defaults; Run launches what is shown', async (page) => {
  const r = {}
  await page.goto(`${frontUrl}/agent-orgs`, { waitUntil: 'domcontentloaded' }); await settle(page, 1500)
  await page.locator(sel(`org-card-${ids.launchOrg}`)).getByRole('button', { name: 'Run', exact: true }).click()
  await page.locator(sel('org-launch-page')).waitFor({ timeout: 120000 }); await settle(page, 3000)
  r.root = (await page.locator(`${sel('org-launch-card')} ${sel('chat-model-trigger')}`).innerText()).replace(/\s+/g, ' ')
  const drawer = await openDrawer(page)
  await waitFor('writer seeded', async () => (await rowState(drawer, '/writer')).customized === 'true', 60000)
  const toggle = memberRow(drawer, '/pair').locator(sel('run-member-toggle')).first()
  if (await toggle.getAttribute('aria-expanded') !== 'true') { await toggle.click(); await delay(600) }
  r.seeded = { writer: await rowState(drawer, '/writer'), pair: await rowState(drawer, '/pair'), pairLead: await rowState(drawer, '/pair/lead'),
    pairEngineer: await rowState(drawer, '/pair/engineer'), pairUnoffered: await rowState(drawer, '/pair/unoffered') }
  assert(r.root.includes(MODEL_LABEL), 'Org root seeded from the Org default', r.root)
  assert(r.seeded.writer.customized === 'true' && r.seeded.writer.summary.includes(ALT_LABEL) && r.seeded.pair.customized === 'true' && r.seeded.pair.summary.includes(ALT_LABEL), 'writer and placed team seeded', r.seeded)
  assert(r.seeded.pairEngineer.customized === 'true' && /grok/i.test(r.seeded.pairEngineer.summary), 'placed-team engineer seeded (Grok)', r.seeded)
  assert(r.seeded.pairLead.customized === 'false' && r.seeded.pairUnoffered.customized === 'false' && r.seeded.pairUnoffered.note?.includes(NOT_OFFERED), 'unseeded team members follow the team; unusable default has a note', r.seeded)
  await shot(page, 'DLP-002-org-launch-seeded-1280', 1280)
  await shot(page, 'DLP-002-org-launch-seeded-390', 390)
  await closeDrawer(drawer)
  await page.locator(sel('org-launch-run')).click()
  await page.waitForURL(/mode=active/, { timeout: 180000 }); await settle(page, 2500)
  const params = new URL(page.url().includes('#') ? page.url().split('#')[1] : page.url(), 'http://probe.local').searchParams
  r.orgRunId = params.get('runId') ?? params.get('rootRunId') ?? params.get('orgRunId')
  const tree = (await gql('query($id:String!){getAgentOrgRunConfig(orgRunId:$id){executionTree}}', { id: r.orgRunId })).getAgentOrgRunConfig.executionTree
  const root = tree.rootOrg ?? tree.root_org
  const writer = root.members.find((m) => m.address === '/writer')
  const pair = root.members.find((m) => m.address === '/pair')
  r.launched = { root: lc(pick(root, 'defaultLaunchConfiguration')), writer: lc(pick(writer, 'launchConfiguration')), pair: lc(pick(pair, 'defaultLaunchConfiguration')),
    pairMembers: Object.fromEntries(pair.members.map((m) => [m.address, lc(pick(m, 'launchConfiguration'))])) }
  const alt = { runtime: AGY, model: ALT }
  assert(JSON.stringify(r.launched) === JSON.stringify({ root: { runtime: AGY, model: MODEL }, writer: alt, pair: alt,
    pairMembers: { '/pair/lead': alt, '/pair/engineer': { runtime: GROK, model: GROK_MODEL }, '/pair/unoffered': alt } }), 'launched Org run is not what the form showed', r.launched)
  return r
})

/** New chat for the Manager on the given AGY model; the first message is sent; returns the new run ID. */
const startManagerChat = async (page, model, firstMessage) => {
  await newChatFor(page, '/agents', names.manager)
  await chooseModel(page, page.locator(sel('chat-composer')), AGY, model)
  await typeAndSend(page, firstMessage)
  await page.waitForURL((u) => /\/chat\?id=/.test(u.toString()) && !/id=temp-/.test(u.toString()), { timeout: 180000 })
  const runId = new URL(page.url().includes('#') ? page.url().split('#')[1] : page.url(), 'http://probe.local').searchParams.get('id')
  await page.locator('[data-testid="agent-workspace-surface"]').waitFor({ timeout: 120000 }); await settle(page, 1500)
  return runId
}

defineCase('DLP-003', 'AC-001/003/004/005/010: Manager chat from the UI; copies and a second Pair copy from its composer; teammate refusal, helper copy and Grok engineer from the copy lead\'s conversation; Settings rows', async (page) => {
  const r = {}
  r.runId = await startManagerChat(page, MODEL, 'Hello. Marker DLP-003.')
  await waitFor('manager answered', async () => /DLP-003[\s\S]*OK/.test(await conversationText(page)), 60000)
  // The Squad copy: the delegating conversation shows its five notes (AC-005).
  r.squadCall = await callFromComposer(page, 'delegate Squad', 'delegate_task', { recipient_address: address('squad'), description: 'Squad work.' })
  r.squadNotesShown = squadNotes().map((note) => r.squadCall.includes(note))
  assert(r.squadCall.includes('"delegated":true') && r.squadNotesShown.every(Boolean), 'delegation result in the conversation lacks a note', { call: r.squadCall, expected: squadNotes() })
  await shot(page, 'DLP-003-conversation-squad-notes-1280', 1280)
  // Agent copies: the Pair (its unoffered member falls back to the team default) and the Writer (usable default, no note).
  r.pairCall = await callFromComposer(page, 'delegate Pair', 'delegate_task', { recipient_address: address('pair'), description: 'Pair work.' })
  const pairNote = noteText({ name: 'unoffered', layer: 'agent', runtime: AGY, model: NOT_OFFERED, detail: unofferedReason(NOT_OFFERED), runsOn: `${agentRuntimeName(AGY)} / ${ALT}`, origin: 'its team default' })
  assert(r.pairCall.includes('"delegated":true') && r.pairCall.includes(pairNote), 'Pair delegation note not shown', { call: r.pairCall, pairNote })
  r.writerCall = await callFromComposer(page, 'delegate Writer', 'delegate_task', { recipient_address: address('writer'), description: 'Write.' })
  assert(r.writerCall.includes('"delegated":true') && !r.writerCall.includes('launch_notes'), 'Writer delegation should carry no note', r.writerCall)
  // A second copy at the Pair address is resolved on its own again (collaboration-model-contract: each copy records its own snapshot): same note.
  r.extraCall = await callFromComposer(page, 'second Pair copy', 'delegate_task', { recipient_address: address('pair'), description: 'Second Pair work.' })
  assert(r.extraCall.includes('"delegated":true') && r.extraCall.includes(pairNote), 'second Pair copy should carry the same note', r.extraCall)
  // A message to an outside address is not found: messaging never brings anyone in.
  r.outsideCall = await callFromComposer(page, 'message an outside address', 'send_message_to', { recipient_address: address('badsettings'), content: 'Hi.' })
  assert(r.outsideCall.includes('COLLABORATION_TARGET_NOT_FOUND'), 'an outside message should be not found', r.outsideCall)
  await shot(page, 'DLP-003-conversation-copies-1280', 1280)

  // From the copy lead's own conversation (a copy member the user opens in the sidebar).
  const tree = await agentTree(r.runId)
  const squad = membersOf(teamCopies(tree, 'squad')[0])
  r.squadMembers = squad
  await openSidebarAgent(page, squad.lead)
  r.teammateCall = await callFromComposer(page, 'teammate delegation', 'delegate_task', { recipient_address: '/unoffered', description: 'Teammate work.' })
  assert(r.teammateCall.includes('COLLABORATION_SELF_TARGET_REJECTED') && !r.teammateCall.includes('"delegated":true'), 'a teammate is refused, not delegated', r.teammateCall)
  r.helperCall = await callFromComposer(page, 'helper delegation', 'delegate_task', { recipient_address: address('badsettings'), description: 'Helper work.' })
  const helperNote = noteText({ name: names.badsettings, layer: 'agent', runtime: GROK, model: GROK_MODEL, detail: 'Its model settings are invalid: Value is not one of the supported options.', runsOn: `${agentRuntimeName(AGY)} / ${MODEL}`, origin: 'inherited from the run' })
  assert(r.helperCall.includes('"delegated":true') && r.helperCall.includes(helperNote), 'helper delegation note not shown', { call: r.helperCall, helperNote })
  r.helperAgainCall = await callFromComposer(page, 'helper again', 'delegate_task', { recipient_address: address('badsettings'), description: 'More helper work.' })
  assert(r.helperAgainCall.includes('"delegated":true') && r.helperAgainCall.includes(helperNote), 'each helper copy carries its note', r.helperAgainCall)
  r.engineerCall = await callFromComposer(page, 'message the Grok engineer', 'send_message_to', { recipient_address: '/engineer', content: 'Please list the directory.' })
  assert(r.engineerCall.includes('"accepted":true'), 'message to the engineer not accepted', r.engineerCall)
  await shot(page, 'DLP-003-copy-lead-conversation-1280', 1280)
  // AC-001: the engineer answers on Grok (only the recorded Grok replay lists alpha.txt); it never started on AGY.
  await openSidebarAgent(page, squad.engineer)
  await waitFor('engineer Grok reply', async () => (await conversationText(page)).includes('alpha.txt'), 90000, 1500)
  assert((await agyLaunchesOf(squad.engineer)).length === 0, 'the engineer started on AGY', await agyLaunchesOf(squad.engineer))
  await shot(page, 'DLP-003-engineer-grok-reply-1280', 1280)

  // Settings (AC-010).
  await openAgentRun(page, r.runId)
  const view = await openSettings(page)
  r.rootEditable = await view.locator(sel('existing-run-root-card')).count()
  // autobyteus-366: the run's Settings show its own card and the hint, no list of copies.
  r.copiesListShown = await view.locator(sel('run-delegated-launches')).count()
  r.copiesHint = await view.locator(sel('existing-run-copies-hint')).count()
  assert(r.copiesListShown === 0 && r.copiesHint === 1, 'the run\'s Settings: no copies list, the hint', r)
  r.rows = await delegatedRows(page, { kind: 'agent', id: r.runId })
  assert(r.rootEditable === 1, 'the run root card is still shown', r)
  assertSquadRows(r.rows, 'Agent run')
  assertPairCopyRows(r.rows, 'Agent run')
  const writer = rowsAt(r.rows, address('writer'))[0]
  assert(writer && writer.badge === 'Delegated copy' && writer.source === 'agent_default' && writer.launch.includes(ALT_LABEL), 'Writer delegated copy row', writer)
  // Two Pair copies, each with its own recorded values (team default; the engineer on Grok).
  const pairTeams = rowsAt(r.rows, address('pair')).filter((row) => !row.member && row.badge === 'Delegated copy')
  const pairEngineers = rowsAt(r.rows, `${address('pair')}/engineer`).filter((row) => row.source === 'agent_default')
  assert(pairTeams.length === 2 && pairTeams.every((row) => row.source === 'team_default' && row.launch.includes(ALT_LABEL)) && pairEngineers.length === 2 && pairEngineers.every((row) => /grok/i.test(row.launch)),
    'two Pair copy rows, each on its recorded values', { pairTeams, pairEngineers })
  assert(rowsAt(r.rows, `${address('squad')}/unoffered`).filter((row) => !row.member).length === 0, 'a refused teammate delegation left no copy row', r.rows)
  // A running copy's card and its Team copy's rows offer no control: every model is locked.
  r.editable = r.rows.filter((row) => !row.locked || row.controls > 0).map((row) => row.test)
  assert(r.editable.length === 0, 'running copies offer no controls', r.editable)
  await shot(page, 'DLP-003-agent-run-settings-880', 880)
  await shot(page, 'DLP-003-agent-run-settings-390', 390)
  return r
})

defineCase('DLP-004', 'AC-010: Team run (New chat) and Org run (Org launch page) whose manager delegates the Squad and the Pair from the composer: Settings lists the rows', async (page) => {
  const r = {}
  await newChatFor(page, '/agent-teams', names.home)
  await chooseModel(page, page.locator(sel('chat-composer')), AGY, MODEL)
  const before = new Set(await teamRunIds(ids.home))
  await typeAndSend(page, callTool('delegate_task', { recipient_address: address('squad'), description: 'Squad work.' }))
  await page.waitForURL(/\/workspace/, { timeout: 180000 })
  r.teamRunId = await waitFor('new team run', async () => (await teamRunIds(ids.home)).find((id) => !before.has(id)), 60000)
  await waitFor('Squad copy in the team run', async () => teamCopies(await hostTeamTree(r.teamRunId), 'squad').length === 1, 120000, 1500)
  await settle(page, 1500)
  r.teamPairCall = await callFromComposer(page, 'team: delegate Pair', 'delegate_task', { recipient_address: address('pair'), description: 'Pair work.' })
  assert(r.teamPairCall.includes('"delegated":true') && r.teamPairCall.includes('launch_notes'), 'team root: Pair delegation note not shown', r.teamPairCall)
  await openTeamRun(page, r.teamRunId, ids.home)
  await openSettings(page)
  r.teamRows = await delegatedRows(page, { kind: 'team', id: r.teamRunId })
  assertSquadRows(r.teamRows, 'Team run')
  assertPairCopyRows(r.teamRows, 'Team run')
  await shot(page, 'DLP-004-team-run-settings-880', 880)

  await page.goto(`${frontUrl}/agent-orgs`, { waitUntil: 'domcontentloaded' }); await settle(page, 1500)
  await page.locator(sel(`org-card-${ids.hostOrg}`)).getByRole('button', { name: 'Run', exact: true }).click()
  await page.locator(sel('org-launch-page')).waitFor({ timeout: 120000 }); await settle(page, 2500)
  await chooseModel(page, page.locator(sel('org-launch-card')), AGY, MODEL)
  await page.locator(sel('org-launch-run')).click()
  await page.waitForURL(/mode=active/, { timeout: 180000 }); await settle(page, 2500)
  const params = new URL(page.url().includes('#') ? page.url().split('#')[1] : page.url(), 'http://probe.local').searchParams
  r.orgRunId = params.get('runId') ?? params.get('rootRunId') ?? params.get('orgRunId')
  await page.locator('[data-test^="agent-org-agent-row-"]').filter({ hasText: /manager/i }).first().click(); await settle(page, 2500)
  r.orgSquadCall = await callFromComposer(page, 'org: delegate Squad', 'delegate_task', { recipient_address: address('squad'), description: 'Squad work.' })
  assert(r.orgSquadCall.includes('"delegated":true') && squadNotes().every((note) => r.orgSquadCall.includes(note)), 'org root: Squad notes not shown', r.orgSquadCall)
  r.orgPairCall = await callFromComposer(page, 'org: delegate Pair', 'delegate_task', { recipient_address: address('pair'), description: 'Pair work.' })
  assert(r.orgPairCall.includes('"delegated":true') && r.orgPairCall.includes('launch_notes'), 'org root: Pair delegation note not shown', r.orgPairCall)
  await openSettings(page)
  r.orgRows = await delegatedRows(page, { kind: 'org', id: r.orgRunId })
  assertSquadRows(r.orgRows, 'Org run')
  assertPairCopyRows(r.orgRows, 'Org run')
  await shot(page, 'DLP-004-org-run-settings-880', 880)
  return r
})

defineCase('DLP-005', 'AC-006/REQ-004: the root model is retired mid-run; delegation that needs the inherited layer fails in the conversation with what to do next (FU-030, SR-015 R3) and adds nothing, an outside message is not found; an own usable default still works', async (page) => {
  const r = {}
  await offerAgyModels([MODEL, ALT, RETIRING])
  r.runId = await startManagerChat(page, RETIRING, 'Hello. Marker DLP-005.')
  await waitFor('manager answered', async () => /DLP-005[\s\S]*OK/.test(await conversationText(page)), 60000)
  await offerAgyModels([MODEL, ALT])
  // FU-030 / SR-015 R3 (CR-500-005): the inherited-layer refusal, with its next step.
  const refusal = (name) => `${name} can't be delegated to: it would use this run's model '${RETIRING}', which ${agentRuntimeName(AGY)} no longer offers. Set a model for ${name} in its settings, or change this run's model, then delegate again.`
  r.plainCall = await callFromComposer(page, 'delegate Plain', 'delegate_task', { recipient_address: address('plain'), description: 'Plain work.' })
  assert(!r.plainCall.includes('"delegated":true') && r.plainCall.includes(refusal(names.plain)), 'delegation failure text', { call: r.plainCall, expected: refusal(names.plain) })
  r.squadCall = await callFromComposer(page, 'delegate Squad', 'delegate_task', { recipient_address: address('squad'), description: 'Squad work.' })
  assert(!r.squadCall.includes('"delegated":true') && r.squadCall.includes(refusal(names.squad)), 'team delegation failure text', { call: r.squadCall, expected: refusal(names.squad) })
  r.bringCall = await callFromComposer(page, 'message Unoffered', 'send_message_to', { recipient_address: address('unoffered'), content: 'Help.' })
  assert(r.bringCall.includes('"accepted":false') && r.bringCall.includes('COLLABORATION_TARGET_NOT_FOUND') && r.bringCall.includes('delegate_task'), 'outside message is not found', r.bringCall)
  const tree = await agentTree(r.runId)
  assert(teamCopies(tree, 'squad').length === 0 && !objectsIn(tree).some((x) => x.address === address('unoffered')) && !objectsIn(tree).some((x) => x.address === address('plain')), 'a failed delegation or message added something', tree)
  r.ownCall = await callFromComposer(page, 'delegate Reviewer', 'delegate_task', { recipient_address: address('reviewer'), description: 'Review work.' })
  assert(r.ownCall.includes('"delegated":true'), 'an own usable default should still delegate', r.ownCall)
  await shot(page, 'DLP-005-conversation-failures-1280', 1280)
  await openSettings(page)
  r.rows = await delegatedRows(page, { kind: 'agent', id: r.runId })
  assert(r.rows.length === 1 && r.rows[0].test === address('reviewer') && r.rows[0].source === 'agent_default' && r.rows[0].launch.includes(ALT_LABEL), 'Settings lists only the reviewer copy', r.rows)
  await shot(page, 'DLP-005-settings-880', 880)
  return r
})

/**
 * Gives the Team copies' own files the released pre-change shape (no launch sources, no member launches, `taskAgent.origin`;
 * delegated-copy-restore-from-own-file D-5) and forgets the own-file completion, so the next start converts them as an
 * upgrade from a release before it does.
 */
const OWN_FILE_COMPLETION_MIGRATION_ID = '20261019_delegated_copy_own_file_complete_v1'
const stripToPreChangeShape = async (teamRunIds) => {
  const files = []
  const visit = async (dir) => {
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name)
      if (entry.isDirectory()) { if (!['agy-project', '.agents', 'db'].includes(entry.name)) await visit(file); continue }
      if (!entry.isFile() || !/^(collaboration_tree|team_run_execution_tree|agent_org_run_execution_tree)\.json$/.test(entry.name)) continue
      const text = await fs.readFile(file, 'utf8')
      if (teamRunIds.some((id) => text.includes(id))) files.push(file)
    }
  }
  await visit(dataRoot)
  let stripped = 0
  // A pre-change copy recorded no launch sources and no launch of its own per member. Since autobyteus-461's own-run
  // layout a copy's tree is its own team_run_execution_tree.json, where a member's launch is required (since a7bd0548d0):
  // an upgrade gives a pre-change member its Team's launch (own-file-completion.ts: `member.launchConfiguration ??
  // root.defaultLaunchConfiguration`), so the stripped member carries the Team's. Deleting it left the copies out of every
  // tree (autobyteus-705 DLP-006, 697 FU-001).
  const stripTeam = (team) => {
    if (!team || !('defaultLaunchConfiguration' in team)) return
    delete team.defaultLaunchSource
    for (const member of team.members) {
      if ('launchConfiguration' in member) member.launchConfiguration = structuredClone(team.defaultLaunchConfiguration)
      delete member.launchSource; delete member.followsTeam
    }
    stripped += 1
  }
  for (const file of files) {
    const saved = JSON.parse(await fs.readFile(file, 'utf8'))
    for (const entry of objectsIn(saved)) if (teamRunIds.includes(entry.teamRunId)) { stripTeam(entry); stripTeam(entry.source) }
    // A copy's own file (these are catalog copies) carries the released `origin`; a pre-change Team copy recorded no
    // launch source (since the own-run layout, the Team's own launch source is `taskAgent.launchSource`).
    if (saved.taskAgent) { const { launchSource: _source, ...taskAgent } = saved.taskAgent; saved.taskAgent = { ...taskAgent, origin: 'catalog' } }
    await fs.writeFile(file, JSON.stringify(saved, null, 2))
  }
  const db = new DatabaseSync(fileURLToPath(dbUrl))
  try { db.prepare('DELETE FROM app_data_migration_records WHERE migration_id = ?').run(OWN_FILE_COMPLETION_MIGRATION_ID) } finally { db.close() }
  return { files: files.map((f) => path.relative(dataRoot, f)), stripped }
}

defineCase('DLP-006', 'AC-009/QR-002: runs saved before this change (stripped while the backend is down, as after an upgrade) reopen: Settings shows "Source not recorded" and Team values; a copy member starts on the Team value', async (page) => {
  const r = {}
  r.runId = await startManagerChat(page, MODEL, callTool('delegate_task', { recipient_address: address('squad'), description: 'Squad work.' }))
  await waitFor('Squad copy', async () => teamCopies(await agentTree(r.runId), 'squad').length === 1, 120000, 1500)
  r.pairCall = await callFromComposer(page, 'delegate Pair', 'delegate_task', { recipient_address: address('pair'), description: 'Pair work.' })
  await waitFor('Pair copy', async () => teamCopies(await agentTree(r.runId), 'pair').length === 1, 120000, 1500)
  await newChatFor(page, '/agent-teams', names.home)
  await chooseModel(page, page.locator(sel('chat-composer')), AGY, MODEL)
  const before = new Set(await teamRunIds(ids.home))
  await typeAndSend(page, callTool('delegate_task', { recipient_address: address('squad'), description: 'Squad work.' }))
  await page.waitForURL(/\/workspace/, { timeout: 180000 })
  r.teamRunId = await waitFor('new team run', async () => (await teamRunIds(ids.home)).find((id) => !before.has(id)), 60000)
  await waitFor('Squad copy in the team run', async () => teamCopies(await hostTeamTree(r.teamRunId), 'squad').length === 1, 120000, 1500)
  const agentRun = await agentTree(r.runId)
  const agentCopy = teamCopies(agentRun, 'squad')[0]
  const pair = teamCopies(agentRun, 'pair')[0]
  const teamCopy = teamCopies(await hostTeamTree(r.teamRunId), 'squad')[0]
  r.copies = { agentCopy: pick(agentCopy, 'teamRunId'), pair: pick(pair, 'teamRunId'), teamCopy: pick(teamCopy, 'teamRunId') }
  r.agentCopyMembers = membersOf(agentCopy)
  // The app is quit, its saved runs are in the pre-change shape, and it starts again.
  await stopOwned(backend)
  r.stripped = await stripToPreChangeShape(Object.values(r.copies))
  assert(r.stripped.stripped >= 3, 'pre-change shape not applied', r.stripped)
  backend = await startBackend('backend-restarted')
  await openAgentRun(page, r.runId)
  await openSettings(page)
  r.agentRows = await delegatedRows(page, { kind: 'agent', id: r.runId })
  const notRecorded = (rows, addr, label) => { const row = rowsAt(rows, addr).find((x) => !x.member); assert(row && row.source === 'not_recorded', `${label}: ${addr} source not recorded`, { row, rows }); return row }
  notRecorded(r.agentRows, address('squad'), 'Agent run')
  notRecorded(r.agentRows, address('pair'), 'Agent run')
  const agentEngineer = rowsAt(r.agentRows, `${address('squad')}/engineer`).find((x) => x.member)
  const pairEngineer = rowsAt(r.agentRows, `${address('pair')}/engineer`).find((x) => x.member)
  assert(agentEngineer?.source === 'not_recorded' && agentEngineer.launch.includes(MODEL_LABEL), 'Agent run: copy engineer on the Team value, source not recorded', agentEngineer)
  assert(pairEngineer?.source === 'not_recorded' && pairEngineer.launch.includes(ALT_LABEL), 'Agent run: Pair engineer on the Team value, source not recorded', pairEngineer)
  await shot(page, 'DLP-006-agent-run-settings-not-recorded-880', 880)
  // The copy member starts on the Team value (AGY, root model), not on its agent default.
  await backToConversation(page)
  await typeAndSend(page, 'Resume. Marker DLP-006.')
  await waitFor('manager answered after restart', async () => /DLP-006[\s\S]*OK/.test(await conversationText(page)), 90000)
  await openSidebarAgent(page, r.agentCopyMembers.lead)
  r.toEngineer = await callFromComposer(page, 'pre-change copy: message engineer', 'send_message_to', { recipient_address: '/engineer', content: 'Old-shape work.' })
  assert(r.toEngineer.includes('"accepted":true'), 'message to the engineer not accepted', r.toEngineer)
  await waitFor('engineer started on AGY', async () => (await agyLaunchesOf(r.agentCopyMembers.engineer)).length > 0, 90000, 1000)
  r.engineerLaunches = await agyLaunchesOf(r.agentCopyMembers.engineer)
  assert(JSON.stringify(r.engineerLaunches) === JSON.stringify([MODEL]), 'pre-change copy engineer did not start on the Team value', r.engineerLaunches)
  await openTeamRun(page, r.teamRunId, ids.home)
  await openSettings(page)
  r.teamRows = await delegatedRows(page, { kind: 'team', id: r.teamRunId })
  notRecorded(r.teamRows, address('squad'), 'Team run')
  const teamEngineer = rowsAt(r.teamRows, `${address('squad')}/engineer`).find((x) => x.member)
  assert(teamEngineer?.source === 'not_recorded' && teamEngineer.launch.includes(MODEL_LABEL), 'Team run: copy engineer on the Team value', teamEngineer)
  await shot(page, 'DLP-006-team-run-settings-not-recorded-880', 880)
  return r
})

defineCase('DLP-008', 'SR-005 (AC-011): plain New chat → typed text → heading switcher → a Team with member defaults: its members are seeded; the text and the root are kept', async (page) => {
  const r = {}
  await page.goto(`${frontUrl}/agent-teams`, { waitUntil: 'domcontentloaded' }); await settle(page, 1500)
  await page.locator(sel('app-left-panel-primary-nav')).getByText('Chat', { exact: true }).click()
  await page.waitForURL(/\/chat(\?|$)/, { timeout: 60000 }); await page.locator(sel('chat-new')).waitFor({ timeout: 60000 }); await settle(page, 2000)
  r.headingBefore = await page.locator(sel('run-target-name')).innerText()
  const input = page.locator(`${sel('chat-composer')} textarea`).first()
  await input.click(); await input.fill('hell'); await delay(300)
  const rootModel = () => page.locator(`${sel('chat-composer')} ${sel('chat-model-trigger')}`).first().innerText()
  r.rootBefore = (await rootModel()).replace(/\s+/g, ' ')
  await page.locator(sel('run-target-switcher-trigger')).click()
  await page.locator(sel('run-target-switcher-menu')).waitFor()
  await page.locator(sel(`run-target-switcher-option-${ids.build}`)).click()
  await waitFor('heading switched to the Build team', async () => (await page.locator(sel('run-target-name')).innerText()) === names.build, 30000, 500)
  r.text = await input.inputValue()
  r.rootAfter = (await rootModel()).replace(/\s+/g, ' ')
  assert(r.text === 'hell' && r.rootAfter === r.rootBefore, 'the switcher kept neither the typed text nor the root', r)
  const drawer = await openDrawer(page)
  await waitFor('engineer seeded after the switch', async () => (await rowState(drawer, '/engineer')).customized === 'true', 60000)
  r.rows = { lead: await rowState(drawer, '/lead'), engineer: await rowState(drawer, '/engineer'), reviewer: await rowState(drawer, '/reviewer'), unoffered: await rowState(drawer, '/unoffered') }
  assert(/grok/i.test(r.rows.engineer.summary), 'engineer seeded from its Grok default', r.rows)
  assert(r.rows.reviewer.customized === 'true' && r.rows.reviewer.summary.includes(ALT_LABEL), 'reviewer seeded from its ALT default', r.rows)
  assert(r.rows.lead.customized === 'false' && r.rows.lead.note === null, 'lead (no default) follows the root', r.rows)
  assert(r.rows.unoffered.customized === 'false' && r.rows.unoffered.note?.includes(NOT_OFFERED), 'unusable default: follows the root with a note', r.rows)
  await shot(page, 'DLP-008-switcher-team-seeded-880', 880)
  await shot(page, 'DLP-008-switcher-team-seeded-390', 390)
  await closeDrawer(drawer)
  return r
})

/** The heading switcher of the current start surface (New chat or the Org launch page) → the definition with `id`. */
const switchTarget = async (page, id) => {
  await page.locator(sel('run-target-switcher-trigger')).first().click()
  await page.locator(sel('run-target-switcher-menu')).waitFor()
  await page.locator(sel(`run-target-switcher-option-${id}`)).click(); await settle(page, 1500)
}
const plainNewChat = async (page) => {
  await page.goto(`${frontUrl}/agent-teams`, { waitUntil: 'domcontentloaded' }); await settle(page, 1500)
  await page.locator(sel('app-left-panel-primary-nav')).getByText('Chat', { exact: true }).click()
  await page.waitForURL(/\/chat(\?|$)/, { timeout: 60000 }); await page.locator(sel('chat-new')).waitFor({ timeout: 60000 }); await settle(page, 2000)
}

defineCase('DLP-009', 'SR-005 (AC-011, AC-012): carried starts seed members: Team A → Team B (B\'s seeds only), New chat → Org (placed team and agents seeded; Run readback), Org launch page → Team (seeded)', async (page) => {
  const r = {}
  // New chat → Build team → Pair team: the Pair's seeds only, none of Build's (its reviewer row is gone).
  await plainNewChat(page)
  await chooseModel(page, page.locator(sel('chat-composer')), AGY, MODEL)
  await switchTarget(page, ids.build)
  let drawer = await openDrawer(page)
  await waitFor('Build engineer seeded', async () => (await rowState(drawer, '/engineer')).customized === 'true', 60000)
  await closeDrawer(drawer)
  await switchTarget(page, ids.pair)
  await waitFor('heading on the Pair team', async () => (await page.locator(sel('run-target-name')).innerText()) === names.pair, 30000)
  drawer = await openDrawer(page)
  await waitFor('Pair engineer seeded', async () => (await rowState(drawer, '/engineer')).customized === 'true', 60000)
  r.pair = { lead: await rowState(drawer, '/lead'), engineer: await rowState(drawer, '/engineer'), unoffered: await rowState(drawer, '/unoffered'), reviewerRows: await memberRow(drawer, '/reviewer').count() }
  assert(/grok/i.test(r.pair.engineer.summary) && r.pair.lead.customized === 'false' && r.pair.unoffered.customized === 'false'
    && r.pair.unoffered.note?.includes(NOT_OFFERED) && r.pair.reviewerRows === 0, 'Team A → Team B: B seeded, nothing of A left', r.pair)
  await shot(page, 'DLP-009-team-to-team-seeded-880', 880)
  await closeDrawer(drawer)

  // New chat → the Org: its placed team and direct agent are seeded on the Org launch page; Run launches what is shown.
  await plainNewChat(page)
  await chooseModel(page, page.locator(sel('chat-composer')), AGY, MODEL)
  await switchTarget(page, ids.launchOrg)
  await page.locator(sel('org-launch-page')).waitFor({ timeout: 120000 }); await settle(page, 2500)
  r.orgRoot = (await page.locator(`${sel('org-launch-card')} ${sel('chat-model-trigger')}`).innerText()).replace(/\s+/g, ' ')
  drawer = await openDrawer(page)
  await waitFor('Org writer seeded after the switch', async () => (await rowState(drawer, '/writer')).customized === 'true', 60000)
  const toggle = memberRow(drawer, '/pair').locator(sel('run-member-toggle')).first()
  if (await toggle.getAttribute('aria-expanded') !== 'true') { await toggle.click(); await delay(600) }
  r.org = { writer: await rowState(drawer, '/writer'), pair: await rowState(drawer, '/pair'), pairEngineer: await rowState(drawer, '/pair/engineer'), pairUnoffered: await rowState(drawer, '/pair/unoffered') }
  assert(r.orgRoot.includes(MODEL_LABEL), 'carried Org start keeps the composer root', r.orgRoot)
  assert(r.org.writer.summary.includes(ALT_LABEL) && r.org.pair.customized === 'true' && r.org.pair.summary.includes(ALT_LABEL)
    && /grok/i.test(r.org.pairEngineer.summary) && r.org.pairUnoffered.note?.includes(NOT_OFFERED), 'carried Org start: placed team and agents seeded', r.org)
  await shot(page, 'DLP-009-chat-to-org-seeded-1280', 1280)
  await closeDrawer(drawer)
  await page.locator(sel('org-launch-run')).click()
  await page.waitForURL(/mode=active/, { timeout: 180000 }); await settle(page, 2500)
  const params = new URL(page.url().includes('#') ? page.url().split('#')[1] : page.url(), 'http://probe.local').searchParams
  r.orgRunId = params.get('runId') ?? params.get('rootRunId') ?? params.get('orgRunId')
  const tree = (await gql('query($id:String!){getAgentOrgRunConfig(orgRunId:$id){executionTree}}', { id: r.orgRunId })).getAgentOrgRunConfig.executionTree
  const root = tree.rootOrg ?? tree.root_org
  const pair = root.members.find((m) => m.address === '/pair')
  r.launched = { root: lc(pick(root, 'defaultLaunchConfiguration')), writer: lc(pick(root.members.find((m) => m.address === '/writer'), 'launchConfiguration')),
    pair: lc(pick(pair, 'defaultLaunchConfiguration')), pairEngineer: lc(pick(pair.members.find((m) => m.address === '/pair/engineer'), 'launchConfiguration')) }
  const alt = { runtime: AGY, model: ALT }
  assert(JSON.stringify(r.launched) === JSON.stringify({ root: { runtime: AGY, model: MODEL }, writer: alt, pair: alt, pairEngineer: { runtime: GROK, model: GROK_MODEL } }),
    'carried Org start did not launch what the form showed', r.launched)

  // The Org launch page heading switcher → a Team (carried start): New chat for it with its members seeded.
  await page.goto(`${frontUrl}/agent-orgs`, { waitUntil: 'domcontentloaded' }); await settle(page, 1500)
  await page.locator(sel(`org-card-${ids.launchOrg}`)).getByRole('button', { name: 'Run', exact: true }).click()
  await page.locator(sel('org-launch-page')).waitFor({ timeout: 120000 }); await settle(page, 2500)
  await switchTarget(page, ids.build)
  await page.locator(sel('chat-new')).waitFor({ timeout: 120000 }); await settle(page, 2000)
  r.headingFromOrg = await page.locator(sel('run-target-name')).innerText()
  drawer = await openDrawer(page)
  await waitFor('Build engineer seeded after the Org page switch', async () => (await rowState(drawer, '/engineer')).customized === 'true', 60000)
  r.fromOrg = { engineer: await rowState(drawer, '/engineer'), reviewer: await rowState(drawer, '/reviewer'), lead: await rowState(drawer, '/lead'), unoffered: await rowState(drawer, '/unoffered') }
  assert(r.headingFromOrg === names.build && /grok/i.test(r.fromOrg.engineer.summary) && r.fromOrg.reviewer.summary.includes(ALT_LABEL)
    && r.fromOrg.lead.customized === 'false' && r.fromOrg.unoffered.note?.includes(NOT_OFFERED), 'Org page → Team: members seeded', r.fromOrg)
  await shot(page, 'DLP-009-org-page-to-team-seeded-880', 880)
  await closeDrawer(drawer)
  return r
})

defineCase('DLP-010', 'Preserved (DS-006): "+" on a Team run copies its recorded member settings and seeds nothing', async (page) => {
  const r = {}
  assert(state.buildRunId, 'needs DLP-001 (its Build team run)')
  // DLP-001 launched: lead on ALT (the user's choice), engineer on Grok (seeded), reviewer reset to follow the root.
  await page.goto(`${frontUrl}/workspace`, { waitUntil: 'domcontentloaded' }); await settle(page, 2500)
  const teamRow = page.locator(sel(`workspace-team-row-${state.buildRunId}`))
  await waitFor('Build team run row', async () => {
    if (await teamRow.isVisible().catch(() => false)) return true
    await expandWorkspaces(page)
    const definitionRow = page.locator(sel(`workspace-team-definition-row-${ids.build}`)).first()
    if (await definitionRow.isVisible().catch(() => false) && await definitionRow.getAttribute('aria-expanded') !== 'true') await definitionRow.click()
    return false
  }, 60000, 1500)
  await teamRow.click(); await settle(page, 2500)
  await page.locator(sel('workspace-header-new-run')).click()
  await page.locator(sel('chat-new')).waitFor({ timeout: 60000 }); await settle(page, 2500)
  const drawer = await openDrawer(page)
  r.copy = { lead: await rowState(drawer, '/lead'), engineer: await rowState(drawer, '/engineer'), reviewer: await rowState(drawer, '/reviewer') }
  // A re-seed would put the reviewer back on its ALT default; the copy keeps the run's value (the root model).
  assert(r.copy.lead.summary.includes(ALT_LABEL) && /grok/i.test(r.copy.engineer.summary) && r.copy.reviewer.summary.includes(MODEL_LABEL)
    && !r.copy.reviewer.summary.includes(ALT_LABEL), '"+" copy re-seeded or lost the run\'s member settings', r.copy)
  await shot(page, 'DLP-010-plus-copy-not-seeded-880', 880)
  await closeDrawer(drawer)
  return r
})

defineCase('DLP-007', 'AC-008/DEC-008: copy A; the engineer\'s default edited in the Agents editor; copy B; Settings shows each copy\'s recorded values; stop and reopen from the UI; copy A\'s engineer then starts on Grok', async (page) => {
  const r = {}
  r.runId = await startManagerChat(page, MODEL, callTool('delegate_task', { recipient_address: address('squad'), description: 'Copy A work.' }))
  await waitFor('copy A', async () => teamCopies(await agentTree(r.runId), 'squad').length === 1, 120000, 1500)
  const copyA = membersOf(teamCopies(await agentTree(r.runId), 'squad')[0])
  // The user edits the engineer's default launch in the Agents editor: AGY with the ALT model.
  await page.goto(`${frontUrl}/agents?view=edit&id=${encodeURIComponent(ids.engineer)}`, { waitUntil: 'domcontentloaded' }); await settle(page, 3000)
  await page.locator('#agent-definition-runtime-kind').waitFor({ timeout: 60000 })
  await page.locator('#agent-definition-runtime-kind').selectOption(AGY); await settle(page, 1500)
  const modelField = page.locator('label', { hasText: /^Model$/ }).first().locator('xpath=..')
  await modelField.locator('button[aria-haspopup="listbox"], button').first().click(); await delay(800)
  await page.locator('[role="option"]').filter({ hasText: ALT_LABEL }).first().click(); await delay(500)
  await page.locator('form button[type="submit"]').last().click()
  r.savedDefault = await waitFor('engineer default saved', async () => {
    const saved = (await gql('query($id:String!){agentDefinition(id:$id){defaultLaunchConfig{runtimeKind llmModelIdentifier}}}', { id: ids.engineer })).agentDefinition?.defaultLaunchConfig
    return saved?.runtimeKind === AGY && saved?.llmModelIdentifier === ALT ? saved : null
  }, 60000, 1000)
  await openAgentRun(page, r.runId)
  r.copyBCall = await callFromComposer(page, 'delegate copy B', 'delegate_task', { recipient_address: address('squad'), description: 'Copy B work.' })
  assert(r.copyBCall.includes('"delegated":true'), 'copy B not delegated', r.copyBCall)
  let view = await openSettings(page)
  r.rowsBefore = await delegatedRows(page, { kind: 'agent', id: r.runId })
  const engineers = (rows) => rowsAt(rows, `${address('squad')}/engineer`).filter((x) => x.member)
  const showsCopies = (rows) => { const e = engineers(rows); return e.length === 2 && e.some((x) => /grok/i.test(x.launch)) && e.some((x) => x.launch.includes(ALT_LABEL) && x.source === 'agent_default') }
  assert(showsCopies(r.rowsBefore), 'Settings: copy A engineer on Grok and copy B engineer on ALT', engineers(r.rowsBefore))
  // Stop the run from Settings, then reopen it by sending a message.
  await view.locator(sel('existing-run-stop')).click()
  await waitFor('run stopped', async () => /Stopped/.test(await view.locator(sel('run-subject-status')).innerText()), 120000, 1000)
  // The stopped run's copies keep their recorded values.
  await backToConversation(page)
  view = await openSettings(page)
  r.rowsStopped = await delegatedRows(page, { kind: 'agent', id: r.runId })
  assert(showsCopies(r.rowsStopped), 'stopped run: the copies keep their recorded values', engineers(r.rowsStopped))
  await shot(page, 'DLP-007-settings-stopped-880', 880)
  await backToConversation(page)
  await typeAndSend(page, 'Resume. Marker DLP-007.')
  await waitFor('manager answered after reopen', async () => /DLP-007[\s\S]*OK/.test(await conversationText(page)), 90000)
  view = await openSettings(page)
  // ...and the running run shows the same copies.
  r.rowsAfter = await delegatedRows(page, { kind: 'agent', id: r.runId })
  assert(JSON.stringify(r.rowsAfter.map((row) => [row.test, row.source, row.badge])) === JSON.stringify(r.rowsStopped.map((row) => [row.test, row.source, row.badge])),
    'running and stopped Settings show different copies', { running: r.rowsAfter, stopped: r.rowsStopped })
  assert(showsCopies(r.rowsAfter), 'Settings after reopen keeps the recorded values', engineers(r.rowsAfter))
  // Copy A's engineer (never started) starts on Grok, its recorded value, not on the edited default.
  await backToConversation(page)
  await openSidebarAgent(page, copyA.lead)
  r.toEngineer = await callFromComposer(page, 'copy A: message engineer', 'send_message_to', { recipient_address: '/engineer', content: 'Please list the directory.' })
  assert(r.toEngineer.includes('"accepted":true'), 'message to copy A engineer not accepted', r.toEngineer)
  await openSidebarAgent(page, copyA.engineer)
  await waitFor('copy A engineer Grok reply', async () => (await conversationText(page)).includes('alpha.txt'), 90000, 1500)
  assert((await agyLaunchesOf(copyA.engineer)).length === 0, 'copy A engineer started on AGY', await agyLaunchesOf(copyA.engineer))
  await shot(page, 'DLP-007-copy-a-engineer-grok-after-reopen-1280', 1280)
  return r
})

/** Actual current-build sidebar controls; no fixture copy of their CSS. */
const stopPaint = (button) => button.evaluate((el) => {
  const css = getComputedStyle(el)
  return { color: css.color, background: css.backgroundColor, transition: css.transitionDuration,
    transitionProperty: css.transitionProperty }
})
const sameState = (actual, expected, label) => assert(JSON.stringify(actual) === JSON.stringify(expected), label, { actual, expected })
const sampleStopPaint = async (page, id, button, transition = '0.15s') => {
  await page.mouse.move(1500, 940); await delay(250)
  const rest = await stopPaint(button)
  await shot(page, `${id}-rest`)
  await button.hover(); await delay(250)
  const hover = await stopPaint(button)
  await shot(page, `${id}-hover`)
  await page.mouse.move(1500, 940); await delay(250)
  const leave = await stopPaint(button)
  await shot(page, `${id}-leave`)
  const result = { rest, hover, leave }
  assert(rest.color === 'rgb(239, 68, 68)' && rest.background === 'rgba(0, 0, 0, 0)'
    && hover.color === 'rgb(220, 38, 38)' && hover.background === 'rgb(254, 242, 242)'
    && rest.transition === transition, `${id} enabled Stop palette/transition`, result)
  sameState(leave, rest, `${id} must return to red on leave`)
  return result
}
const sidebarPaint = async (page, id, copyRow, parentStop, options = {}) => {
  const stop = options.stop ?? copyRow.locator(sel('workspace-delegated-stop'))
  await waitFor(`${id} real sidebar controls`, async () => {
    if (await stop.isVisible().catch(() => false) && await parentStop.isVisible().catch(() => false)) return true
    await expandWorkspaces(page); return false
  }, 60000)
  const reference = await sampleStopPaint(page, `${id}-parent`, parentStop, options.parentTransition ?? '0.15s')
  const unselected = await sampleStopPaint(page, `${id}-copy-unselected`, stop)
  assert(await copyRow.getAttribute('aria-selected') === 'false', 'copy must initially be unselected')
  await copyRow.click(); await settle(page)
  const selectedState = await copyRow.getAttribute('aria-selected')
  const afterRowClick = await sampleStopPaint(page, `${id}-copy-after-row-click`, stop)
  // A Team group can expand without selecting itself. Never manufacture a selected product state.
  return { reference, unselected, afterRowClick, selectedState, viewport: page.viewportSize() }
}
const taskOfCopy = async (input) => {
  const tasks = (await gql('query { tasksWithoutProject { taskId status root { ingressAgentRunId teamRunId closed status } } }')).tasksWithoutProject
  return tasks.find((task) => input.agentRunId ? task.root?.ingressAgentRunId === input.agentRunId : task.root?.teamRunId === input.teamRunId)
}
const rootHistory = async (kind, id) => {
  if (kind === 'AGENT_ORG') return (await gql('query($id:String!){getAgentOrgRootHistory(orgRunId:$id){root_run_id is_active}}', { id })).getAgentOrgRootHistory
  const h = await gql('{listWorkspaceRunHistory(limitPerAgent:50){agentDefinitions{runs{runId isActive terminatedAt}} teamDefinitions{runs{teamRunId isActive terminatedAt}}}}')
  return objectsIn(h).find((r) => (kind === 'AGENT' ? r.runId : r.teamRunId) === id)
}
const rootActive = (record) => record?.isActive ?? record?.is_active
/** Shared native/pending checks; hold request arrival only, then forward it to the real backend. */
const heldSidebarStop = async (page, id, stop, row, { operation, variables, field, key, copy = false }) => {
  const r = { operation, variables, key, requests: [], dialogs: [] }
  const rowState = async () => ({ selected: await row.getAttribute('aria-selected'), current: await row.getAttribute('aria-current'),
    expanded: await row.getAttribute('aria-expanded'), url: page.url() })
  r.rowBefore = await rowState()
  // Native tab traversal back to this already-located button, without firing a synthetic click.
  await stop.focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab')
  r.focus = await stop.evaluate((el) => {
    const css = getComputedStyle(el)
    return { active: el === document.activeElement, visible: el.matches(':focus-visible'), ring: css.boxShadow,
      outline: css.outlineStyle, outlineWidth: css.outlineWidth, label: el.getAttribute('aria-label'), title: el.title, type: el.type }
  })
  assert(r.focus.active && r.focus.visible && (r.focus.ring !== 'none' || (r.focus.outline !== 'none' && r.focus.outlineWidth !== '0px'))
    && r.focus.label && r.focus.title === r.focus.label && r.focus.type === 'button', 'native focus/name missing', r.focus)
  await shot(page, `${id}-keyboard-focus`)
  let release, response, responseError
  const gate = new Promise((resolve) => { release = resolve })
  const handler = async (route) => {
    const body = route.request().postDataJSON()
    if (body?.operationName !== operation) return route.continue()
    r.requests.push(body.variables)
    await gate
    await route.continue()
  }
  const listener = (res) => {
    if (res.url().includes('/graphql') && res.request().method() === 'POST' && res.request().postDataJSON()?.operationName === operation)
      void res.json().then((json) => { response = json }).catch((error) => { responseError = error.message })
  }
  const onDialog = async (dialog) => { r.dialogs.push(dialog.message()); await dialog.dismiss() }
  await page.route('**/graphql', handler); page.on('response', listener); page.on('dialog', onDialog)
  try {
    await page.keyboard.press(key)
    await waitFor(`${id} pending ${operation}`, () => r.requests.length === 1, 10000)
    sameState(r.requests[0], variables, 'wrong Stop variables')
    await page.mouse.move(1500, 940); await delay(250)
    r.pending = await stop.evaluate((el) => ({ disabled: el.disabled, label: el.getAttribute('aria-label'),
      opacity: getComputedStyle(el).opacity, cursor: getComputedStyle(el).cursor, animation: getComputedStyle(el.querySelector('svg')).animationName }))
    r.pending.paint = await stopPaint(stop)
    assert(r.pending.disabled && r.pending.opacity === (copy ? '0.6' : '0.5')
      && r.pending.cursor === (copy ? 'default' : 'not-allowed') && r.pending.paint.color === 'rgb(153, 153, 153)'
      && r.pending.paint.background === 'rgba(0, 0, 0, 0)', 'pending presentation missing', r.pending)
    await shot(page, `${id}-pending`)
    await stop.hover(); await delay(250)
    r.disabledHover = { ...await stopPaint(stop), hovered: await stop.evaluate((el) => el.matches(':hover')) }
    assert(r.disabledHover.hovered && r.disabledHover.color === 'rgb(153, 153, 153)'
      && r.disabledHover.background === 'rgba(0, 0, 0, 0)', 'disabled Stop shows enabled hover', r.disabledHover)
    await shot(page, `${id}-disabled-hover`)
    if (copy) {
      assert(r.pending.label.startsWith('Stopping ') && r.pending.animation === 'pulse', 'copy pending label/pulse missing', r.pending)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      r.reducedMotion = await stop.locator('svg').evaluate((el) => getComputedStyle(el).animationName)
      assert(r.reducedMotion === 'none', 'reduced motion must suppress pulse', r)
      await page.emulateMedia({ reducedMotion: 'no-preference' })
    }
    await page.keyboard.press(key)
    const box = await stop.boundingBox()
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await delay(250)
    assert(r.requests.length === 1 && r.dialogs.length === 0 && await page.getByRole('dialog').count() === 0, 'duplicate Stop or new confirmation', r)
    r.rowPending = await rowState()
    sameState(r.rowPending, r.rowBefore, 'Stop must not select or toggle its row while pending')
    release()
    await waitFor(`${id} real Stop response`, () => response || responseError, 60000)
    assert(!responseError && response?.data?.[field]?.success, 'real Stop failed', { response, responseError })
    r.response = response
    await checkpoint(id, 'Checkpoint', `${operation} real success; disabled-hover and native target verified`)
    return r
  } finally {
    release(); await page.unroute('**/graphql', handler); page.off('response', listener); page.off('dialog', onDialog)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
  }
}
const keyboardStopCopy = async (page, id, stop, input, key, row = stop.locator('xpath=ancestor::*[@data-test="workspace-team-transient-execution-row"][1]')) => {
  const taskBefore = await taskOfCopy(input)
  assert(taskBefore && !taskBefore.root.closed && !['DONE', 'CANCELLED'].includes(taskBefore.status), 'expected open Task before Stop', taskBefore)
  // autobyteus-461 rule 2: a delegated run's sidebar Stop is its own Stop (`stopDelegatedExecution` is gone).
  const own = input.teamRunId ? ['TerminateAgentTeamRun', 'teamRunId', 'terminateAgentTeamRun', input.teamRunId]
    : ['TerminateAgentRun', 'agentRunId', 'terminateAgentRun', input.agentRunId]
  const r = await heldSidebarStop(page, `${id}-copy`, stop, row, { operation: own[0], variables: { [own[1]]: own[3] }, field: own[2], key, copy: true })
  r.taskBefore = taskBefore; r.taskAfter = await taskOfCopy(input); r.input = input
  assert(r.response.data[own[2]].success === true, 'copy must actually stop', r.response)
  assert(r.taskAfter?.taskId === taskBefore.taskId && r.taskAfter.status === taskBefore.status && !r.taskAfter.root.closed, 'Stop closed or changed the Task', r)
  r.parentAfterCopyStop = await rootHistory(input.rootKind, input.rootRunId)
  assert(rootActive(r.parentAfterCopyStop) === true, 'copy Stop affected its parent', r)
  return r
}
const keyboardStopRoot = async (page, id, kind, runId, stop, row, key) => {
  const before = await rootHistory(kind, runId)
  assert(rootActive(before) === true, 'root must still be active after copy resume proof', before)
  const target = { AGENT: ['TerminateAgentRun', 'agentRunId', 'terminateAgentRun'],
    AGENT_TEAM: ['TerminateAgentTeamRun', 'teamRunId', 'terminateAgentTeamRun'],
    AGENT_ORG: ['TerminateAgentOrgRun', 'agentOrgRunId', 'terminateAgentOrgRun'] }[kind]
  const r = await heldSidebarStop(page, `${id}-root`, stop, row, { operation: target[0], variables: { [target[1]]: runId }, field: target[2], key })
  r.historyBefore = before
  r.historyAfter = await waitFor(`${id} inactive root history`, async () => {
    const h = await rootHistory(kind, runId); return rootActive(h) === false ? h : null
  }, 60000)
  await waitFor(`${id} inactive sidebar retains row without Stop`, async () => await row.isVisible() && !(await stop.isVisible().catch(() => false)), 60000)
  if (kind === 'AGENT_ORG') {
    await page.locator(sel(`agent-org-run-archive-${runId}`)).waitFor({ state: 'attached' })
    assert(new URL(page.url().includes('#') ? page.url().split('#')[1] : page.url(), 'http://probe.local').searchParams.get('mode') === 'history', 'Org stop should inspect history', page.url())
  }
  r.urlAfter = page.url()
  await shot(page, `${id}-root-stopped-history`)
  return r
}

defineCase('DCP-001', 'delegated-copy-model-change AC-001/002/004/011, DEC-010: a running copy is locked with a stop icon; Stop from the sidebar; its model changed in Settings and saved; the next message resumes it on that model', async (page) => {
  const r = {}
  r.runId = await startManagerChat(page, MODEL, 'Hello. Marker DCP-001.')
  await waitFor('manager answered', async () => /DCP-001[\s\S]*OK/.test(await conversationText(page)), 60000)
  r.copyCall = await callFromComposer(page, 'delegate Writer', 'delegate_task', { recipient_address: address('writer'), description: 'Draft the notes.' })
  r.copyRunId = /"target_agent_run_id":"([^"]+)"/.exec(r.copyCall)?.[1] ?? null
  assert(r.copyCall.includes('"delegated":true') && r.copyRunId, 'Writer copy not started', r.copyCall)
  await waitFor('copy started on its default', async () => (await agyLaunchesOf(r.copyRunId)).length > 0, 60000)
  // `agyLaunchesOf` lists the `--model` of each AGY launch of the run.
  r.firstModels = await agyLaunchesOf(r.copyRunId)
  assert(r.firstModels.every((model) => model === ALT), 'copy did not start on its default (ALT)', r.firstModels)

  const agentSidebarRow = page.locator(`${sel('workspace-team-transient-execution-row')}[data-agent-run-id="${r.copyRunId}"]`).first()
  r.paint = await sidebarPaint(page, 'DCP-001', agentSidebarRow, page.locator(`${sel('terminate-agent-run')}[data-run-id="${r.runId}"]`))
  await page.locator(`${sel('workspace-agent-run-row')}[data-run-id="${r.runId}"]`).click()
  // Settings: the running copy has the run's stop icon and its model is locked with the hint.
  await openSettings(page)
  // autobyteus-366: the copy's own Settings, with its stop icon in the header.
  const copyCard = await focusedCard(page, r.copyRunId)
  const copyRow = () => copyCard
  await waitFor('the copy\'s Settings header has its stop icon', async () => page.locator(sel('run-member-stop')).isVisible().catch(() => false), 60000)
  r.runningLocked = await copyRow().locator(`${sel('run-setting-model')} ${sel('run-setting-locked')}`).count() > 0
  r.runningHint = await copyRow().locator(sel('run-member-stop-hint')).first().innerText().catch(() => null)
  assert(r.runningLocked && /Stop this copy to change its model/.test(r.runningHint ?? ''), 'running copy should be locked with the hint', r)
  await shot(page, 'DCP-001-settings-running-copy-1280', 1280)

  // Stop from the sidebar row (the same stop icon as a running run); the copy goes offline; the root keeps running.
  const sidebarStop = page.locator(`${sel('workspace-team-transient-execution-row')}[data-agent-run-id="${r.copyRunId}"] ${sel('workspace-delegated-stop')}`).first()
  await waitFor('sidebar copy row has the stop icon', async () => {
    if (await sidebarStop.isVisible().catch(() => false)) return true
    await expandWorkspaces(page)
    return false
  }, 60000, 1000)
  await shot(page, 'DCP-001-sidebar-stop-icon-1280', 1280)
  r.stop = await keyboardStopCopy(page, 'DCP-001', sidebarStop, { rootKind: 'AGENT', rootRunId: r.runId, agentRunId: r.copyRunId }, 'Enter')
  await waitFor('copy stopped (no stop icon, model unlocked)', async () => !(await sidebarStop.isVisible().catch(() => false))
    && (await copyRow().locator(`${sel('run-setting-model')} ${sel('run-setting-locked')}`).count()) === 0, 60000, 1000)
  r.rootStillRunning = await page.locator(sel('existing-run-settings')).getAttribute('data-state')
  assert(r.rootStillRunning === 'active', 'the root should keep running', r.rootStillRunning)
  await shot(page, 'DCP-001-settings-stopped-copy-editable-1280', 1280)

  // Change its model (its card's model menu), then the existing Save bar.
  await chooseCopyModel(page, copyRow(), MODEL)
  await page.locator(sel('existing-run-save-bar')).waitFor({ timeout: 30000 })
  await shot(page, 'DCP-001-settings-copy-changed-save-bar-1280', 1280)
  await page.locator(sel('save-existing-model-config')).click()
  // The bar says "Saved. …" once the Save is done ("Unsaved changes …" before).
  await waitFor('saved', async () => /^\s*Saved\./.test(await page.locator(sel('existing-run-save-bar')).innerText().catch(() => '')), 60000, 1000)
  r.savedSummary = (await cardSummary(copyRow()))
  r.savedSource = await copyRow().getAttribute('data-source')
  // V-11 / CR-461-078: the edit is recorded as the run's own (origin "settings"), shown with no origin text.
  assert(r.savedSummary.includes(MODEL_LABEL) && [null, 'settings'].includes(r.savedSource) && !/default|inherited|configured|recorded/i.test(r.savedSummary.split('·').slice(2).join('·')), 'saved copy row should show the chosen model without an origin', r)
  r.stored = await ownAgentLaunch(r.copyRunId)
  assert(r.stored?.llmModelIdentifier === MODEL, 'choice not recorded on the copy\'s own run', r.stored)
  await shot(page, 'DCP-001-settings-copy-saved-1280', 1280)

  // The next message resumes the copy with its conversation on the chosen model (sent by the manager).
  await backToConversation(page)
  await page.locator(`${sel('workspace-agent-run-row')}[data-run-id="${r.runId}"]`).click(); await settle(page, 1500)
  const before = (await agyLaunchesOf(r.copyRunId)).length
  r.resumeCall = await callFromComposer(page, 'message the copy', 'send_message_to', { target_agent_run_id: r.copyRunId, content: 'One more paragraph.' })
  assert(r.resumeCall.includes('"accepted":true'), 'message to the stopped copy not accepted', r.resumeCall)
  await waitFor('copy resumed', async () => (await agyLaunchesOf(r.copyRunId)).length > before, 60000)
  r.resumedModels = (await agyLaunchesOf(r.copyRunId)).slice(before)
  assert(r.resumedModels.length > 0 && r.resumedModels.every((model) => model === MODEL), 'copy did not resume on the chosen model', r.resumedModels)
  r.rootStop = await keyboardStopRoot(page, 'DCP-001', 'AGENT', r.runId,
    page.locator(`${sel('terminate-agent-run')}[data-run-id="${r.runId}"]`),
    page.locator(`${sel('workspace-agent-run-row')}[data-run-id="${r.runId}"]`), 'Space')
  return r
})

/** In a stopped copy's Settings row: pick a model of its (locked) runtime from the model menu. */
const chooseCopyModel = async (page, row, model) => {
  await row.locator(sel('chat-model-trigger')).first().click()
  // A stopped copy's runtime menu is open since autobyteus-348 (it may switch agent runtime); the model search is in both menus.
  await page.locator(`${sel('chat-model-menu')} ${sel('chat-model-search')}`).waitFor({ state: 'visible', timeout: 60000 })
  await page.locator(`${sel('chat-model-menu')} ${sel('chat-model-search')}`).fill(model)
  await page.locator(sel(`chat-model-search-option-${model}`)).click()
  await page.keyboard.press('Escape'); await delay(300)
}
const saveBarText = (page) => page.locator(sel('existing-run-save-bar')).innerText().catch(() => '')
const saveSettings = async (page) => {
  await page.locator(sel('existing-run-save-bar')).waitFor({ timeout: 30000 })
  await page.locator(sel('save-existing-model-config')).click()
}
const modelLocked = async (row) => (await row.locator(`${sel('run-setting-model')} ${sel('run-setting-locked')}`).count()) > 0
/** The delegating agent (not the user) acts: one scripted tool call sent over the run's backend WebSocket. */
const agentActs = async (route, rootId, payload) => {
  const socket = new WebSocket(ownerSocketUrl(`${backendUrl.replace('http', 'ws')}/ws/${route}/${rootId}`))
  const frames = []
  socket.addEventListener('message', (event) => frames.push(event.data))
  await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }) })
  await waitFor(`${route} socket ready`, () => frames.length > 0, 30000, 200)
  const messageId = `probe-${randomUUID()}`
  socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: messageId, dedupe_key: `agent_run_input:probe:${messageId}`, context_file_paths: [], image_urls: [], ...payload } }))
  await delay(1500); socket.close()
}

defineCase('DCP-002', 'delegated-copy-model-change AC-002/003, IR-002 (Team root, UI): a Team copy stopped from its sidebar row; its Team model changed and saved; the copy lead\'s "+" shows the choice without a reload; the next message resumes the lead on it', async (page) => {
  const r = {}
  await newChatFor(page, '/agent-teams', names.home)
  await chooseModel(page, page.locator(sel('chat-composer')), AGY, MODEL)
  const before = new Set(await teamRunIds(ids.home))
  await typeAndSend(page, callTool('delegate_task', { recipient_address: address('pair'), description: 'Pair work.' }))
  await page.waitForURL(/\/workspace/, { timeout: 180000 })
  r.teamRunId = await waitFor('new team run', async () => (await teamRunIds(ids.home)).find((id) => !before.has(id)), 60000)
  const copy = await waitFor('Pair copy in the team run', async () => teamCopies(await hostTeamTree(r.teamRunId), 'pair')[0], 120000, 1500)
  r.copyTeamRunId = pick(copy, 'teamRunId')
  r.copyMembers = membersOf(copy)
  await waitFor('copy lead started on the Team default', async () => (await agyLaunchesOf(r.copyMembers.lead)).length > 0, 60000)
  assert(JSON.stringify(await agyLaunchesOf(r.copyMembers.lead)) === JSON.stringify([ALT]), 'copy lead did not start on the Team default (ALT)', await agyLaunchesOf(r.copyMembers.lead))
  await openTeamRun(page, r.teamRunId, ids.home)
  // Earlier SSR cases retain stopped copies with the same label; bind to this root and Team address.
  const teamSidebarRow = page.locator(`${sel('workspace-team-transient-execution-row')}[data-team-run-id="${r.teamRunId}"][data-delegated-run-kind="task_team"][data-member-address="${address('pair')}"]`)
  await waitFor('one exact Team copy sidebar row', async () => await teamSidebarRow.count() === 1, 60000)
  r.sidebarTarget = await teamSidebarRow.evaluate(el => ({ rootRunId: el.dataset.teamRunId, address: el.dataset.memberAddress, kind: el.dataset.delegatedRunKind }))
  const parentStop = page.locator(sel(`workspace-team-row-${r.teamRunId}`)).locator('xpath=..').getByRole('button', { name: 'Terminate team', exact: true })
  r.paint = await sidebarPaint(page, 'DCP-002', teamSidebarRow, parentStop)
  await openTeamRun(page, r.teamRunId, ids.home)
  await openSettings(page)
  // autobyteus-366: the Team copy's own settings are its group view, reached from one of its members.
  const teamCard = await focusedCard(page, r.copyMembers.lead, { group: true })
  const teamRow = () => teamCard
  await waitFor('the Team copy\'s Settings header has its stop icon', async () => page.locator(sel('run-member-stop')).isVisible().catch(() => false), 60000)
  r.runningLocked = await modelLocked(teamRow())
  r.runningHint = await teamRow().locator(sel('run-member-stop-hint')).first().innerText().catch(() => null)
  assert(r.runningLocked && /Stop .+ to change its settings/.test(r.runningHint ?? ''), 'running Team copy should be locked with the hint', r)
  // Stop from the copy's own sidebar row (the Team row, not one of its members).
  const sidebarStop = teamSidebarRow.locator(sel('workspace-delegated-stop'))
  await waitFor('sidebar Team copy row has the stop icon', async () => {
    if (await sidebarStop.isVisible().catch(() => false)) return true
    await expandWorkspaces(page)
    return false
  }, 60000, 1000)
  await shot(page, 'DCP-002-sidebar-team-copy-stop-1280', 1280)
  r.stop = await keyboardStopCopy(page, 'DCP-002', sidebarStop, { rootKind: 'AGENT_TEAM', rootRunId: r.teamRunId, teamRunId: r.copyTeamRunId }, 'Space')
  await waitFor('Team copy stopped (model unlocked)', async () => !(await sidebarStop.isVisible().catch(() => false)) && !(await modelLocked(teamRow())), 60000, 1000)
  assert(await page.locator(sel('existing-run-settings')).getAttribute('data-state') === 'active', 'the root should keep running')
  // The Team model: its followers take it (REQ-002).
  await chooseCopyModel(page, teamRow(), MODEL)
  await saveSettings(page)
  const dialog = page.getByRole('dialog', { name: 'Change all members?', exact: true })
  assert(/engineer/i.test(await dialog.innerText()), 'Missing engineer override')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await waitFor('saved', async () => /^\s*Saved\./.test(await saveBarText(page)), 60000, 1000)
  r.savedTeamSummary = (await cardSummary(teamRow()))
  assert(r.savedTeamSummary.includes(MODEL_LABEL), 'Team copy row should show the chosen model', r)
  // The Team default and the lead's next launch must agree.
  const ownTree = await teamTree(r.copyTeamRunId)
  const ownDefault = objectsIn(ownTree).find((record) => record.defaultLaunchConfiguration || record.default_launch_configuration)
  const defaultLaunch = ownDefault?.defaultLaunchConfiguration ?? ownDefault?.default_launch_configuration
  assert((defaultLaunch?.llmModelIdentifier ?? defaultLaunch?.llm_model_identifier) === MODEL, 'Team choice not recorded', { defaultLaunch })
  await shot(page, 'DCP-002-settings-team-copy-saved-1280', 1280)
  // IR-002: without a reload, the copy lead's conversation context carries the choice: "+" from it prefills it.
  await backToConversation(page)
  await openSidebarAgent(page, r.copyMembers.lead)
  await page.locator(sel('workspace-header-new-run')).click()
  await page.locator(sel('chat-new')).waitFor({ timeout: 60000 }); await settle(page, 1500)
  r.plusModel = (await page.locator(`${sel('chat-composer')} ${sel('chat-model-trigger')}`).innerText()).replace(/\s+/g, ' ')
  assert(r.plusModel.includes(MODEL_LABEL) && !r.plusModel.includes(ALT_LABEL), '"+" from the copy lead should prefill the chosen model', r.plusModel)
  await shot(page, 'DCP-002-plus-from-copy-lead-1280', 1280)
  // The next message is sent by the root manager, not the last-selected copy lead.
  await openTeamRun(page, r.teamRunId, ids.home)
  await page.locator(sel(`workspace-team-member-${r.teamRunId}-/manager`)).click()
  await settle(page, 1000)
  const resumeFrom = (await agyLaunchesOf(r.copyMembers.lead)).length
  r.resume = await callFromComposer(page, 'message the copy lead', 'send_message_to', { target_agent_run_id: r.copyMembers.lead, content: 'Please continue.' })
  assert(r.resume.includes('"accepted":true'), 'message to the stopped copy not accepted', r.resume)
  await waitFor('copy lead resumed', async () => (await agyLaunchesOf(r.copyMembers.lead)).length > resumeFrom, 60000)
  r.resumedModels = (await agyLaunchesOf(r.copyMembers.lead)).slice(resumeFrom)
  assert(r.resumedModels.length && r.resumedModels.every(model => model === MODEL), 'lead resumed on the old model', r.resumedModels)
  r.rootStop = await keyboardStopRoot(page, 'DCP-002', 'AGENT_TEAM', r.teamRunId, parentStop,
    page.locator(sel(`workspace-team-row-${r.teamRunId}`)), 'Enter')
  return r
})

defineCase('DCP-003', 'delegated-copy-model-change AC-001/002 (Org root, UI): a copy stopped from its Settings row (its Org sidebar stop icon goes away); its model changed and saved; the next message resumes it on that model', async (page) => {
  const r = {}
  await page.goto(`${frontUrl}/agent-orgs`, { waitUntil: 'domcontentloaded' }); await settle(page, 1500)
  await page.locator(sel(`org-card-${ids.hostOrg}`)).getByRole('button', { name: 'Run', exact: true }).click()
  await page.locator(sel('org-launch-page')).waitFor({ timeout: 120000 }); await settle(page, 2500)
  await chooseModel(page, page.locator(sel('org-launch-card')), AGY, MODEL)
  await page.locator(sel('org-launch-run')).click()
  await page.waitForURL(/mode=active/, { timeout: 180000 }); await settle(page, 2500)
  const params = new URL(page.url().includes('#') ? page.url().split('#')[1] : page.url(), 'http://probe.local').searchParams
  r.orgRunId = params.get('runId') ?? params.get('rootRunId') ?? params.get('orgRunId')
  await page.locator('[data-test^="agent-org-agent-row-"]').filter({ hasText: /manager/i }).first().click(); await settle(page, 2500)
  r.copyCall = await callFromComposer(page, 'org: delegate Writer', 'delegate_task', { recipient_address: address('writer'), description: 'Draft the notes.' })
  r.copyRunId = /"target_agent_run_id":"([^"]+)"/.exec(r.copyCall)?.[1] ?? null
  assert(r.copyCall.includes('"delegated":true') && r.copyRunId, 'Writer copy not started', r.copyCall)
  await waitFor('copy started', async () => (await agyLaunchesOf(r.copyRunId)).length > 0, 60000)
  const orgStop = page.locator(`${sel('workspace-team-transient-execution-row')}[data-agent-run-id="${r.copyRunId}"]`).locator('xpath=..').locator(sel('workspace-delegated-stop')).first()
  await waitFor('Org sidebar copy row has the stop icon', async () => {
    if (await orgStop.isVisible().catch(() => false)) return true
    await expandWorkspaces(page)
    return false
  }, 60000, 1000)
  const orgCopyRow = page.locator(`${sel('workspace-team-transient-execution-row')}[data-agent-run-id="${r.copyRunId}"]`)
  const orgRootRow = page.locator(sel(`agent-org-run-open-${r.orgRunId}`))
  const orgRootStop = orgRootRow.locator('xpath=..').getByRole('button', { name: 'Stop Agent Org', exact: true })
  r.paint = await sidebarPaint(page, 'DCP-003', orgCopyRow, orgRootStop, { stop: orgStop, parentTransition: '0s' })
  await page.locator('[data-test^="agent-org-agent-row-"]').filter({ hasText: /manager/i }).first().click(); await settle(page, 1500)
  await shot(page, 'DCP-003-org-sidebar-stop-icon-1280', 1280)
  await openSettings(page)
  const copyCard = await focusedCard(page, r.copyRunId)
  const row = () => copyCard
  await waitFor('the copy\'s Settings header has its stop icon', async () => page.locator(sel('run-member-stop')).isVisible().catch(() => false), 60000)
  const input = { rootKind: 'AGENT_ORG', rootRunId: r.orgRunId, agentRunId: r.copyRunId }
  r.settingsTaskBefore = await taskOfCopy(input)
  // Preserve the original Settings stop/save/resume coverage.
  await page.locator(sel('run-member-stop')).click()
  await waitFor('copy stopped (model unlocked)', async () => !(await modelLocked(row())), 60000, 1000)
  assert(!(await orgStop.isVisible().catch(() => false)), 'the Org sidebar stop icon should go away once the copy is stopped')
  r.settingsTaskAfter = await taskOfCopy(input)
  assert(r.settingsTaskAfter?.taskId === r.settingsTaskBefore?.taskId && !r.settingsTaskAfter.root.closed, 'Settings Stop must leave Task open', r)
  await chooseCopyModel(page, row(), MODEL)
  await saveSettings(page)
  await waitFor('saved', async () => /^\s*Saved\./.test(await saveBarText(page)), 60000, 1000)
  r.savedSummary = (await cardSummary(row()))
  assert(r.savedSummary.includes(MODEL_LABEL) && [null, 'settings'].includes(await row().getAttribute('data-source')) && !/default|inherited|configured|recorded/i.test(r.savedSummary.split('·').slice(2).join('·')), 'saved copy row should show the chosen model without an origin', r)
  const stored = await ownAgentLaunch(r.copyRunId)
  assert(stored?.llmModelIdentifier === MODEL, 'choice not recorded on the copy\'s own run', stored)
  await shot(page, 'DCP-003-org-settings-copy-saved-1280', 1280)
  await backToConversation(page)
  await page.locator('[data-test^="agent-org-agent-row-"]').filter({ hasText: /manager/i }).first().click(); await settle(page, 2000)
  const resumeFrom = (await agyLaunchesOf(r.copyRunId)).length
  r.resume = await callFromComposer(page, 'org: message the copy', 'send_message_to', { target_agent_run_id: r.copyRunId, content: 'One more paragraph.' })
  assert(r.resume.includes('"accepted":true'), 'message to the stopped copy not accepted', r.resume)
  await waitFor('copy resumed', async () => (await agyLaunchesOf(r.copyRunId)).length > resumeFrom, 60000)
  r.resumedModels = (await agyLaunchesOf(r.copyRunId)).slice(resumeFrom)
  assert(r.resumedModels.every((model) => model === MODEL), 'copy did not resume on the chosen model', r.resumedModels)
  // Also prove the changed sidebar composition on this Org host, with the resumed test-owned copy.
  await waitFor('Org sidebar copy resumed', () => orgStop.isVisible().catch(() => false), 60000)
  r.stop = await keyboardStopCopy(page, 'DCP-003', orgStop, input, 'Enter', orgCopyRow)
  await waitFor('Org sidebar copy Stop hidden after real stop', async () => !(await orgStop.isVisible().catch(() => false)), 60000)
  const sidebarResumeFrom = (await agyLaunchesOf(r.copyRunId)).length
  r.sidebarResume = await callFromComposer(page, 'org: resume sidebar-stopped copy', 'send_message_to', { target_agent_run_id: r.copyRunId, content: 'Continue after sidebar Stop.' })
  assert(r.sidebarResume.includes('"accepted":true'), 'sidebar-stopped copy did not resume', r.sidebarResume)
  await waitFor('Org sidebar-stopped copy resumed', async () => (await agyLaunchesOf(r.copyRunId)).length > sidebarResumeFrom, 60000)
  r.sidebarResumedModels = (await agyLaunchesOf(r.copyRunId)).slice(sidebarResumeFrom)
  assert(r.sidebarResumedModels.every((model) => model === MODEL), 'sidebar-resumed copy model changed', r)
  r.rootStop = await keyboardStopRoot(page, 'DCP-003', 'AGENT_ORG', r.orgRunId, orgRootStop, orgRootRow, 'Space')
  return r
})

defineCase('DCP-004', 'delegated-copy-model-change AC-011, AC-005 (UI): the delegating agent wakes the copy while the user edits: Save is refused and records nothing; after a Save and an app (backend) restart the choice is shown and the copy resumes on it', async (page) => {
  const r = {}
  r.runId = await startManagerChat(page, MODEL, 'Hello. Marker DCP-004.')
  await waitFor('manager answered', async () => /DCP-004[\s\S]*OK/.test(await conversationText(page)), 60000)
  r.copyCall = await callFromComposer(page, 'delegate Writer', 'delegate_task', { recipient_address: address('writer'), description: 'Draft the notes.' })
  r.copyRunId = /"target_agent_run_id":"([^"]+)"/.exec(r.copyCall)?.[1] ?? null
  assert(r.copyRunId, 'Writer copy not started', r.copyCall)
  await waitFor('copy started', async () => (await agyLaunchesOf(r.copyRunId)).length > 0, 60000)
  await openSettings(page)
  let copyCard = await focusedCard(page, r.copyRunId)
  const row = () => copyCard
  await waitFor('the copy\'s Settings header has its stop icon', async () => page.locator(sel('run-member-stop')).isVisible().catch(() => false), 60000)
  await page.locator(sel('run-member-stop')).click()
  await waitFor('copy stopped', async () => !(await modelLocked(row())), 60000, 1000)
  await chooseCopyModel(page, row(), MODEL)
  await page.locator(sel('existing-run-save-bar')).waitFor({ timeout: 30000 })
  // While the edit is unsaved, the delegating agent messages the copy and wakes it.
  const wakeFrom = (await agyLaunchesOf(r.copyRunId)).length
  await agentActs('agent', r.runId, { agent_run_id: r.runId, content: callTool('send_message_to', { target_agent_run_id: r.copyRunId, content: 'Are you there?' }) })
  await waitFor('copy woken by its delegating agent', async () => (await agyLaunchesOf(r.copyRunId)).length > wakeFrom, 60000)
  await saveSettings(page)
  // The refusal is shown at the top of Settings; the edit stays unsaved.
  r.refusal = await waitFor('the Save is refused', async () => {
    const text = await page.locator(sel('existing-run-settings')).innerText().catch(() => '')
    // FU-030 (autobyteus-500): "<name> is running, so its settings can't be saved now. Stop it, then save again."
    return /is running, so its settings can't be saved now\. Stop it, then save again\./.test(text) && !/^\s*Saved\./.test(await saveBarText(page)) ? text.match(/[^\n]*is running, so its settings can't be saved now\. Stop it[^\n]*/)[0] : null
  }, 60000, 1000)
  r.barAfterRefusal = await saveBarText(page)
  r.storedAfterRefusal = await ownAgentLaunch(r.copyRunId)
  assert(r.storedAfterRefusal?.llmModelIdentifier !== MODEL, 'a refused Save recorded a choice', r.storedAfterRefusal)
  await shot(page, 'DCP-004-save-refused-copy-running-1280', 1280)
  // Stop it again and Save.
  await waitFor('the copy\'s Settings header has its stop icon again', async () => page.locator(sel('run-member-stop')).isVisible().catch(() => false), 60000)
  await page.locator(sel('run-member-stop')).click()
  await waitFor('copy stopped again', async () => !(await modelLocked(row())), 60000, 1000)
  if (!(await page.locator(sel('existing-run-save-bar')).isVisible().catch(() => false))) await chooseCopyModel(page, row(), MODEL)
  await saveSettings(page)
  await waitFor('saved', async () => /^\s*Saved\./.test(await saveBarText(page)), 60000, 1000)
  // AC-005: the app restarts (the backend process), the run is reopened: Settings still shows the choice.
  await stopOwned(backend)
  backend = await startBackend('backend-restarted-dcp-004')
  // File/hash navigation does not reload the desktop renderer as an HTTP navigation does.
  if (desktop) await page.reload({ waitUntil: 'domcontentloaded' })
  await openAgentRun(page, r.runId)
  await openSettings(page)
  copyCard = await focusedCard(page, r.copyRunId)
  r.afterRestartSummary = (await cardSummary(row()))
  assert(r.afterRestartSummary.includes(MODEL_LABEL) && !r.afterRestartSummary.includes(ALT_LABEL), 'after the restart Settings should show the chosen model', r)
  await shot(page, 'DCP-004-settings-after-restart-1280', 1280)
  await backToConversation(page)
  await page.locator(`${sel('workspace-agent-run-row')}[data-run-id="${r.runId}"]`).click(); await settle(page, 1500)
  await typeAndSend(page, 'Resume. Marker DCP-004-RESTART.')
  await waitFor('manager answered after the restart', async () => /DCP-004-RESTART[\s\S]*OK/.test(await conversationText(page)), 90000)
  const resumeFrom = (await agyLaunchesOf(r.copyRunId)).length
  r.resume = await callFromComposer(page, 'message the copy after the restart', 'send_message_to', { target_agent_run_id: r.copyRunId, content: 'After the restart.' })
  assert(r.resume.includes('"accepted":true'), 'message to the copy not accepted', r.resume)
  await waitFor('copy resumed after the restart', async () => (await agyLaunchesOf(r.copyRunId)).length > resumeFrom, 60000)
  r.resumedModels = (await agyLaunchesOf(r.copyRunId)).slice(resumeFrom)
  assert(r.resumedModels.every((model) => model === MODEL), 'copy did not resume on the chosen model after the restart', r.resumedModels)
  return r
})

defineCase('DCP-005', 'delegated-copy-model-change REQ-001 (any member), AC-010 scenario (Team root, UI): one member of a Team copy, after it has run, gets its own model in Settings; the other rows stay as they were; its next turn resumes its conversation on that model while the coordinator keeps its own', async (page) => {
  const r = {}
  await newChatFor(page, '/agent-teams', names.home)
  await chooseModel(page, page.locator(sel('chat-composer')), AGY, MODEL)
  const before = new Set(await teamRunIds(ids.home))
  await typeAndSend(page, callTool('delegate_task', { recipient_address: address('pair'), description: 'Pair review work.' }))
  await page.waitForURL(/\/workspace/, { timeout: 180000 })
  r.teamRunId = await waitFor('new team run', async () => (await teamRunIds(ids.home)).find((id) => !before.has(id)), 60000)
  const copy = await waitFor('Pair copy in the team run', async () => teamCopies(await hostTeamTree(r.teamRunId), 'pair')[0], 120000, 1500)
  r.copyTeamRunId = pick(copy, 'teamRunId')
  r.members = membersOf(copy)
  const member = 'unoffered'
  // autobyteus-461 TC-12 / A-6: the copy lead addresses its teammate from its own team's root.
  const memberAddress = `/${member}`
  await waitFor('copy lead started', async () => (await agyLaunchesOf(r.members.lead)).length > 0, 60000)
  // The member runs once, from the copy lead's own conversation (on the Team value).
  await openTeamRun(page, r.teamRunId, ids.home)
  await openSidebarAgent(page, r.members.lead)
  r.firstCall = await callFromComposer(page, 'copy lead → member', 'send_message_to', { recipient_address: memberAddress, content: 'First review.' })
  assert(r.firstCall.includes('"accepted":true'), 'message to the member not accepted', r.firstCall)
  await waitFor('member ran once', async () => (await agyLaunchesOf(r.members[member])).length > 0, 60000)
  r.memberFirst = await agyLaunchDetailsOf(r.members[member])
  assert(JSON.stringify(r.memberFirst.map(([model]) => model)) === JSON.stringify([ALT]), 'member did not run on the Team value first', r.memberFirst)

  // 729 AC-009: stop this member only, not the copy or its delegator.
  const held = await callFromComposer(page, 'begin long review', 'send_message_to', { recipient_address: memberAddress, content: 'HOLD_TURN review' })
  assert(held.includes('"accepted":true'), 'long review not accepted')
  await openTeamRun(page, r.teamRunId, ids.home)
  await openSettings(page)
  const memberCard = await focusedCard(page, r.members[member])
  const stop = page.locator(sel('run-member-stop'))
  assert(await stop.getAttribute('aria-label') === 'Stop ' + member && await modelLocked(memberCard), 'Wrong member stop or lock')
  r.memberBusy = await waitFor('member actually working', async () => {
    const status = await page.locator(sel('run-subject-status')).innerText()
    return status.trim() === 'Running' && status
  }, 30000)
  await stop.click()
  await waitFor('member alone unlocked', async () => !(await stop.isVisible()) && !(await modelLocked(memberCard)), 60000)
  const active = async id => (await gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){isActive}}', { id })).getTeamRunResumeConfig.isActive
  assert(await active(r.teamRunId) && await active(r.copyTeamRunId), 'Member stop also stopped a Team')
  // autobyteus-366: the Team copy's group view (its card and its members' rows), reached from its lead.
  const teamKey = `team:${r.copyTeamRunId}`
  // Read the Grok catalog before comparing labels. The raw id lacks the default
  // effort until the catalog arrives, even though the persisted choice is identical.
  await focusedCard(page, r.members.engineer)
  const teamCard = await focusedCard(page, r.members.lead, { group: true })
  // autobyteus-461 TC-12 and SR-084 step 2f: a member row of the copy is keyed by its own address (the copy's own view) or by
  // its tree row key (`team_member:<copy>:<agent>`); either names the same row.
  const memberRowOf = (key) => page.locator(`${sel('existing-run-settings')} [data-test="run-member-${key.own}"], ${sel('existing-run-settings')} [data-test="run-member-${key.tree}"]`).first()
  const rowOf = (key) => key === teamKey ? teamCard : memberRowOf(key)
  const keyOf = (name) => ({ own: `/${name}`, tree: `team_member:${r.copyTeamRunId}:${r.members[name]}` })
  assert(await modelLocked(teamCard), 'Live copy Team model must stay locked')
  const summaryOf = async (key) => key === teamKey ? cardSummary(teamCard) : (await rowOf(key).locator(sel('run-member-summary')).first().innerText()).replace(/\s+/g, ' ')
  const engineerRecord = async () => {
    // Rule 2: the copy team is read from its own run.
    const own = await teamTree(r.copyTeamRunId)
    const execution = objectsIn(own).find(member => pick(member, 'agentRunId') === r.members.engineer && member.address === '/engineer')
    assert(execution, 'Engineer own execution missing', own)
    return { execution }
  }
  r.engineerBefore = await engineerRecord()
  // Rule 2 / SR-064: the copy team's own file: its default and each member's own launch.
  const ownModels = async () => {
    const own = await teamTree(r.copyTeamRunId)
    const modelOf = (config) => pick(config, 'llmModelIdentifier') ?? null
    const team = objectsIn(own).find((record) => record.defaultLaunchConfiguration || record.default_launch_configuration)
    return { team: modelOf(team?.defaultLaunchConfiguration ?? team?.default_launch_configuration),
      members: Object.fromEntries(objectsIn(own).filter((m) => typeof m.address === 'string' && m.address !== '/' && pick(m, 'agentRunId') && pick(m, 'launchConfiguration'))
        .map((m) => [m.address.slice(1), modelOf(pick(m, 'launchConfiguration'))])) }
  }
  r.ownBefore = await ownModels()
  await waitFor('Grok catalog summary', async () => (await summaryOf(keyOf('engineer'))).includes('Grok 4.7'), 30000)
  r.before = { team: await summaryOf(teamKey), lead: await summaryOf(keyOf('lead')), engineer: await summaryOf(keyOf('engineer')), member: await summaryOf(keyOf(member)) }
  // The member's own card: its model; then back to the Team copy's group view.
  await chooseCopyModel(page, await focusedCard(page, r.members[member]), MODEL)
  await saveSettings(page)
  await waitFor('saved', async () => /^\s*Saved\./.test(await saveBarText(page)), 60000, 1000)
  await focusedCard(page, r.members[member], { group: true })
  r.after = { team: await summaryOf(teamKey), lead: await summaryOf(keyOf('lead')), engineer: await summaryOf(keyOf('engineer')), member: await summaryOf(keyOf(member)) }
  r.memberSource = await rowOf(keyOf(member)).getAttribute('data-source')
  assert(r.after.member.includes(MODEL_LABEL) && !r.after.member.includes(ALT_LABEL) && [null, 'settings'].includes(r.memberSource) && !/default|inherited|configured|recorded/i.test(r.after.member), 'the member row should show its new model without an origin', r)
  r.engineerAfter = await engineerRecord()
  assert(r.after.team === r.before.team && r.after.lead === r.before.lead
    && r.after.engineer === r.before.engineer
    && JSON.stringify(r.engineerAfter) === JSON.stringify(r.engineerBefore), 'the other rows should keep their exact settings', r)
  // The whole Team copy card: the edited member with its unchanged teammates (the Save bar would cover a viewport shot).
  await shot(page, 'DCP-005-settings-team-copy-member-saved-1280', 1280)
  await page.locator(sel('existing-run-settings')).screenshot({ path: path.join(outDir, 'DCP-005-team-copy-card-member-saved.png') })
  r.ownAfter = await ownModels()
  const expected = { team: r.ownBefore.team, members: { ...r.ownBefore.members, [member]: MODEL } }
  assert(r.ownBefore.members[member] !== MODEL && JSON.stringify(r.ownAfter) === JSON.stringify(expected), 'the choice should be saved on the member\'s own launch only', { before: r.ownBefore, after: r.ownAfter })

  // Its next turn: from the copy lead's conversation; the member resumes its conversation on the choice; the lead keeps its own.
  await backToConversation(page)
  const leadFrom = (await agyLaunchesOf(r.members.lead)).length
  const memberFrom = (await agyLaunchesOf(r.members[member])).length
  await openSidebarAgent(page, r.members.lead)
  r.secondCall = await callFromComposer(page, 'copy lead → member again', 'send_message_to', { recipient_address: memberAddress, content: 'Second review.' })
  assert(r.secondCall.includes('"accepted":true'), 'second message to the member not accepted', r.secondCall)
  await waitFor('member resumed', async () => (await agyLaunchesOf(r.members[member])).length > memberFrom, 60000)
  r.memberResume = (await agyLaunchDetailsOf(r.members[member])).slice(memberFrom)
  r.leadResume = (await agyLaunchesOf(r.members.lead)).slice(leadFrom)
  assert(r.memberResume.length === 1 && r.memberResume[0][0] === MODEL && r.memberResume[0][1], 'the member should resume its conversation on the chosen model', r.memberResume)
  assert(r.leadResume.length === 0, 'member stop restarted the coordinator', r.leadResume)
  return r
})

// Focused stopped-parent regression shares the existing public fixture/runtime/UI helpers.
if (onlyCases?.some(id => id.startsWith('SSR-'))) registerSavedRefreshCases({ defineCase, assert, waitFor, delay, sel, startManagerChat, callFromComposer, address,
  agentTree, objectsIn, pick, teamCopies, membersOf, openSettings, backToConversation,
  openMember, chooseCopyModel, saveSettings, saveBarText, shot, agyLaunchDetailsOf, MODEL, ALT, MODEL_LABEL, ALT_LABEL,
  modelLocked, conversationText, typeAndSend, focusedCard, subjectCard, groupRow, cardSummary, gql, teamTree })
registerDelegatedCopyOwnFileCases({ defineCase, assert, waitFor, delay, sel, settle, shot, gql, callTool, objectsIn, pick,
  newChatFor, chooseModel, typeAndSend, callFromComposer, conversationText, openSidebarAgent, openTeamRun, openSettings,
  backToConversation, delegatedRows, rowsAt, openDrawer, closeDrawer, openMember, memberRow, saveSettings, saveBarText,
  focusedCard, subjectCard, groupRow, cardSummary,
  agyLaunchDetailsOf, teamTree, teamRunIds, AGY, GROK, MODEL, ALT, GROK_MODEL, MODEL_LABEL, ALT_LABEL,
  env: () => ({ frontUrl, dataRoot, outDir }) })
registerSkillImprovementRemovalCases({ defineCase, assert, waitFor, delay, sel, settle, shot, gql, callTool, objectsIn, pick,
  newChatFor, chooseModel, typeAndSend, callFromComposer, conversationText, openAgentRun, openTeamRun,
  agyLaunchDetailsOf, teamTree, teamRunIds, AGY, MODEL, ALT,
  /** Quits the backend, runs `between` while it is down, and starts it again on the same data root. */
  restartBackend: async (label, between) => { await stopOwned(backend); if (between) await between(); backend = await startBackend(label) },
  env: () => ({ frontUrl, dataRoot, outDir, dbUrl }) })
registerToolListUpdateCases({ defineCase, assert, waitFor, delay, settle, shot, gql, newChatFor, chooseModel, typeAndSend, callFromComposer,
  callTool, openAgentRun, AGY, MODEL,
  /** The scripted AGY agent's tool calls (`AGY_FAKE_TOOL_LOG`): name, arguments, and the result or the error its MCP client got. */
  agyToolCalls: async () => (await fs.readFile(agyToolLog, 'utf8').catch(() => '')).trim().split('\n').filter(Boolean).map((line) => JSON.parse(line)),
  env: () => ({ frontUrl }) })
registerLargeRunsLoadLessCases({ defineCase, assert, waitFor, delay, sel, settle, shot, gql, callTool, newChatFor, chooseModel, typeAndSend,
  callFromComposer, openTeamRun, expandWorkspaces, teamTree, teamRunIds, pick, objectsIn, AGY, MODEL,
  restartBackend: async (label, between) => { await stopOwned(backend); if (between) await between(); backend = await startBackend(label) },
  env: () => ({ frontUrl, backendUrl, dataRoot, outDir }) })
registerAgentSettingsFocusedCases({ defineCase, assert, waitFor, delay, sel, settle, shot, gql, newChatFor, chooseModel, typeAndSend, callFromComposer,
  conversationText, openSettings, backToConversation, openSidebarAgent, openTeamRun, expandWorkspaces, saveSettings, saveBarText,
  agentTree, teamTree, teamRunIds, objectsIn, pick, agyLaunchesOf, offerAgyModels, AGY, GROK, GROK_MODEL, MODEL, ALT, RETIRING, MODEL_LABEL, ALT_LABEL, RETIRING_LABEL,
  watchStatus: () => new WebSocket(ownerSocketUrl(backendUrl.replace(/^http/, 'ws') + '/ws/run-status')),
  env: () => ({ frontUrl }) })
registerStoredModelNotOfferedCases({ defineCase, assert, waitFor, delay, sel, settle, shot, gql, typeAndSend, conversationText, openSettings,
  backToConversation, openAgentRun, openTeamRun, agyLaunchesOf, offerAgyModels, setAgyModelsMode, agyModelsReads, AGY, MODEL, ALT, RETIRING, ids, names,
  env: () => ({ frontUrl, workspace }) })
// Opt-in: RXM cases stop their run and switch the run section's view.
if (onlyCases?.some(id => id.startsWith('RXM-'))) registerRunExpandMotionLiveCases({ defineCase, assert, waitFor, delay, sel, settle, shot, gql,
  newChatFor, chooseModel, typeAndSend, callFromComposer, callTool, AGY, MODEL, ids, names, address, env: () => ({ frontUrl }) })
// Opt-in: WVC cases archive runs and remove folders, so they run only when selected.
if (onlyCases?.some(id => id.startsWith('WVC-'))) registerWorkspaceViewsChooserCases({ defineCase, assert, waitFor, delay, sel, settle, shot, gql,
  newChatFor, chooseModel, typeAndSend, AGY, MODEL, ids, names, env: () => ({ frontUrl, backendUrl, dataRoot, outDir }) })
const desktopSurface = desktopAdapter({ webDir, outDir, chromium, assert, waitFor })
let exitCode = 0
try {
  assert(desktop || (chrome && existsSync(chrome)), 'Google Chrome not found (use --browser-executable)')
  assert(existsSync(path.join(serverDir, 'dist/app.js')), 'Build the server first: pnpm -C autobyteus-server-ts build')
  assert(!existsSync(outDir), `Output directory exists; pass a fresh --output-dir (${outDir})`)
  await fs.mkdir(outDir, { recursive: true })
  ownedRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'delegated-launch-defaults-'))
  dataRoot = path.join(ownedRoot, 'server-data')
  workspace = path.join(ownedRoot, 'workspace')
  const home = path.join(ownedRoot, 'home')
  const toolsDir = path.join(ownedRoot, 'tools')
  for (const dir of [path.join(dataRoot, 'db'), workspace, home, toolsDir]) await fs.mkdir(dir, { recursive: true })
  missingCodex = path.join(ownedRoot, 'missing', 'codex')
  argvLog = path.join(ownedRoot, 'agy-argv.jsonl')
  agyToolLog = path.join(ownedRoot, 'agy-tool-calls.jsonl')
  agyModelsFile = path.join(toolsDir, 'agy-models.tsv')
  await offerAgyModels([MODEL, ALT])
  const agy = path.join(toolsDir, 'agy')
  // `agy models` logs each read; a `.hang` marker makes it slower than the server's 8 s budget, a `.fail` marker fails it
  // at once (a signed-out CLI): an unreadable list (G5-003).
  await fs.writeFile(agy, `#!/bin/sh\nif [ "$1" = "models" ]; then\n  date +%s >> "${agyModelsFile}.reads"\n`
    + `  if [ -f "${agyModelsFile}.hang" ]; then sleep 30; fi\n  if [ -f "${agyModelsFile}.fail" ]; then echo "not signed in" >&2; exit 1; fi\n`
    + `  cat "${agyModelsFile}"; exit 0\nfi\nexec "${process.execPath}" "${path.join(serverDir, 'tests/fixtures/agy-failure-cli.mjs')}" "$@"\n`, { mode: 0o755 })
  const grok = path.join(toolsDir, 'grok')
  await fs.writeFile(grok, `#!/bin/sh\nexec "${process.execPath}" "${path.join(serverDir, 'tests/fixtures/grok-acp/fake-grok-cli.mjs')}" "$@"\n`, { mode: 0o755 })
  // The server's own database for APP_ENV=development, which the probe reads too (autobyteus-623).
  dbUrl = pathToFileURL(path.join(dataRoot, 'db', 'development.db')).href
  backendPort = await freePort(); const frontendPort = await freePort()
  backendUrl = `http://127.0.0.1:${backendPort}`; frontUrl = `http://127.0.0.1:${frontendPort}`
  Object.assign(evidence, { ownedRoot, backendUrl, frontUrl })
  await fs.writeFile(path.join(dataRoot, '.env'), `APP_ENV=development\nAUTOBYTEUS_SERVER_HOST=${backendUrl}\n`)
  Object.assign(backendEnv, {
    ...baseEnv(), HOME: home, APP_ENV: 'development', AUTOBYTEUS_SERVER_HOST: backendUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontUrl, DISABLE_HTTP_REQUEST_LOGS: 'true',
    ANTIGRAVITY_CLI_COMMAND: agy, AGY_FAKE_CASE: 'linked_skills', AGY_FAKE_ARGV_LOG: argvLog, AGY_FAKE_TOOL_LOG: agyToolLog,
    GROK_BUILD_COMMAND: grok, FAKE_ACP_FIXTURE: path.join(serverDir, 'tests/fixtures/grok-acp/prompt.jsonl'),
    CODEX_APP_SERVER_COMMAND: missingCodex,
  })
  backend = await startBackend('backend')
  await seed()
  evidence.definitions = { ids, names }
  let context, page
  if (desktop) {
    const surface = await desktopSurface.start(backendUrl, process.argv.includes('--skip-build'))
    ;({ browser, context, page, frontUrl } = surface)
    evidence.desktop = surface.identity
  } else {
    spawnOwned('frontend', 'pnpm', ['dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir, { ...baseEnv(), NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl })
    await waitFor('Nuxt dev', async () => (await fetch(`${frontUrl}/chat`, { signal: AbortSignal.timeout(5000) })).ok, 240000, 1000)
    browser = await chromium.launch({ headless: true, executablePath: chrome })
    context = await browser.newContext({ viewport: { width: 1512, height: 952 }, locale: 'en-US' })
    await attachToBrowserContext(context)
    page = await context.newPage()
  }
  page.setDefaultTimeout(30000)
  const browserErrors = []; page.on('pageerror', (e) => browserErrors.push(e.message)); evidence.browserErrors = browserErrors
  // Every page's console with its time (as send-delivery-probe does): which path ended a send shows only there (CRR-013).
  const consolePath = path.join(outDir, 'console.log')
  const consoleLine = (line) => { try { appendFileSync(consolePath, `${new Date().toISOString()} ${line}\n`) } catch { /* evidence only */ } }
  let pageNo = 0
  const recordConsole = (p) => {
    const label = `page${++pageNo}`
    p.on('console', (m) => consoleLine(`${label} ${m.type()} ${m.text().replace(/\s+/g, ' ').slice(0, 2000)}`))
    p.on('pageerror', (e) => consoleLine(`${label} pageerror ${e.message}`))
    // The Org root stream's life: opens, closes, sends and the node's answers (which path rejected a send, CRR-013).
    p.on('websocket', (ws) => {
      const url = new URL(ws.url()); if (!url.pathname.startsWith('/ws/agent-org/')) return
      const name = `${label} ws ${url.pathname}`
      consoleLine(`${name} open`)
      ws.on('close', () => consoleLine(`${name} close`))
      ws.on('socketerror', (e) => consoleLine(`${name} socketerror ${e}`))
      const brief = (raw) => { try { const m = JSON.parse(String(raw)); return ['SEND_MESSAGE', 'AGENT_COMMAND_ACK', 'ERROR', 'ROOT_EXECUTION_VIEW_SNAPSHOT', 'CONNECTED'].includes(m.type)
        ? `${m.type} ${JSON.stringify(m.payload ?? {}).slice(0, 300)}` : null } catch { return null } }
      ws.on('framesent', (f) => { const b = brief(f.payload); if (b) consoleLine(`${name} up ${b}`) })
      ws.on('framereceived', (f) => { const b = brief(f.payload); if (b) consoleLine(`${name} down ${b}`) })
    })
  }
  recordConsole(page); context?.on('page', recordConsole)
  // Warm only Nuxt; desktop uses the built production renderer.
  if (!desktop) for (const route of ['/chat', '/agents', '/agent-teams', '/agent-orgs', '/workspace']) {
    await page.goto(`${frontUrl}${route}`, { waitUntil: 'domcontentloaded' }).catch(() => {}); await delay(4000)
  }
  browserErrors.length = 0
  const selectedCases = onlyCases ? onlyCases.map(id => {
    const found = cases.find(c => c.id === id); assert(found, `Unknown case ${id}`); return found
  }) : cases
  for (const c of selectedCases) {
    await checkpoint(c.id, 'Started', `${desktop ? 'desktop' : 'browser'}; ${outDir}`)
    consoleLine(`=== ${c.id} start`)
    const started = Date.now()
    const errorsBefore = browserErrors.length
    try {
      const details = await c.fn(page, context)
      const errors = browserErrors.slice(errorsBefore)
      assert(errors.length === 0, `browser errors during ${c.id}`, errors)
      evidence.cases[c.id] = { title: c.title, result: 'Pass', ms: Date.now() - started, details }
    } catch (error) {
      exitCode = 1
      await page.screenshot({ path: path.join(outDir, `${c.id}-failure.png`) }).catch(() => {})
      evidence.cases[c.id] = { title: c.title, result: 'Fail', ms: Date.now() - started, error: error.message, details: error.details ?? null }
    }
    const outcome = evidence.cases[c.id]
    consoleLine(`=== ${c.id} ${outcome.result}${outcome.error ? `: ${outcome.error}` : ''}`)
    console.log(`${c.id} ${outcome.result} ${c.title}${outcome.error ? ` — ${outcome.error}` : ''}`)
    await fs.writeFile(path.join(outDir, 'delegated-launch-defaults-evidence.json'), JSON.stringify(evidence, null, 2))
    await checkpoint(c.id, 'Completed', `${outcome.result}; ${outcome.error ?? 'assertions passed'}; ${path.join(outDir, 'delegated-launch-defaults-evidence.json')}`)
  }
  const results = Object.values(evidence.cases).map((outcome) => outcome.result)
  evidence.summary = { pass: results.filter((x) => x === 'Pass').length, fail: results.filter((x) => x === 'Fail').length }
  console.log(`Summary: ${evidence.summary.pass} Pass, ${evidence.summary.fail} Fail`)
} catch (error) {
  exitCode = 1
  evidence.fatal = String(error?.stack ?? error)
  console.error(`[delegated-launch-defaults] ${error.message}`)
} finally {
  if (desktop) {
    try { evidence.cleanup.push({ desktop: await desktopSurface.stop() }) } catch (error) { evidence.cleanup.push({ error: error.message }); exitCode = 1 }
  } else await browser?.close().catch(() => {})
  for (const child of owned.reverse()) evidence.cleanup.push({ pid: child.pid, stop: await stopOwned(child) })
  if (ownedRoot && !keep) { await fs.rm(ownedRoot, { recursive: true, force: true }); evidence.cleanup.push({ removed: ownedRoot }) }
  evidence.completedAt = new Date().toISOString()
  await fs.mkdir(outDir, { recursive: true })
  await fs.writeFile(path.join(outDir, 'delegated-launch-defaults-evidence.json'), JSON.stringify(evidence, null, 2))
  process.exitCode = exitCode
}
