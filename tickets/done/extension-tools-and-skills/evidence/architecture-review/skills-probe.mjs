// The skill half of the design (REQ-003, U-02), with the built server's own classes and a stand-in kit source.
// usage: node skills-probe.mjs <autobyteus-server-ts dir>. Works only in a new temp folder; it starts no agent.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url'
const server = process.argv[2]; const load = (p) => import(pathToFileURL(path.join(server, 'dist', p)).href)
const { SkillService } = await load('skills/services/skill-service.js'); const { SkillLoader } = await load('skills/loader.js')
const { WorkspaceSkillMaterializer } = await load('agent-execution/backends/shared/workspace-skill-materializer.js')
const { RunWorkspaceSkills, planExposedWorkspaceSkillRequests, exposedWorkspaceSkillRequests } = await load('agent-execution/backends/shared/run-workspace-skills.js')
const { createSkillUpdateNotices } = await load('skill-update-notices/skill-update-notices.js')
const { ExtensionPackageInstaller } = await load('extensions/packages/extension-package-installer.js')
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-skills-')); const app = path.join(root, 'app'), ws = path.join(root, 'ws'), pkg = path.join(app, 'extensions/greeter/package')
for (const d of [path.join(app, 'skills'), path.join(app, 'agent-orgs'), ws, path.join(root, 'mem')]) fs.mkdirSync(d, { recursive: true })
const writePkg = (dir, text, folder = 'greeter') => { fs.mkdirSync(path.join(dir, 'skills', folder), { recursive: true }); fs.writeFileSync(path.join(dir, 'skills', folder, 'SKILL.md'), `---\nname: greeter\ndescription: How to greet.\n---\n\n${text}\n`) }
const own = path.join(app, 'skills/own'); fs.mkdirSync(own); fs.writeFileSync(path.join(own, 'SKILL.md'), '---\nname: own\ndescription: Own.\n---\n\nown\n')
const config = { getSkillsDir: () => path.join(app, 'skills'), getAdditionalSkillsDirs: () => [], getAdditionalAgentPackageRoots: () => [], getAppDataDir: () => app, getAgentOrgsDir: () => path.join(app, 'agent-orgs'), get: (_k, d) => d }
let kit = null // Agent Kits stand-in: what `skillsFor(["greeter"])` returns; replaced only by reload()
const loader = new SkillLoader(); const reload = () => { const base = path.join(pkg, 'skills'); kit = fs.existsSync(base) ? fs.readdirSync(base).map((f) => loader.loadSkill(path.join(base, f), true)) : null }
class KitSkillService extends SkillService { resolveConfiguredSkillBindingsForAgent(d) { const b = super.resolveConfiguredSkillBindingsForAgent(d); const taken = new Set(b.map((x) => x.kind === 'resolved' ? x.skill.name : x.name)); return [...b, ...(d?.extensionIds?.includes('greeter') ? (kit ?? []) : []).filter((s) => !taken.has(s.name)).map((skill) => ({ kind: 'resolved', skill }))] } }
const skillService = new KitSkillService({ config, isRuntimeDefaultSkillFolder: () => false })
const quiet = { warn: (...a) => log('warn', a.join(' ').slice(0, 220)) }; const t0 = Date.now(); const log = (k, ...a) => console.log(`${String(Date.now() - t0).padStart(6)} ${k}:`, ...a)
const shares = { list: () => [], shareOf: () => null, of: () => null, onChanged: () => () => {}, watch: () => () => {} }
const materializer = new WorkspaceSkillMaterializer({ runtimeLabel: 'Probe', workspaceSkillsRootSegments: ['.claude', 'skills'] }, { logger: quiet, fileShares: () => new Proxy(shares, { get: (t, k) => t[k] ?? (() => null) }) })
const definition = { id: 'a', name: 'a', skillNames: ['own'], skillScope: 'CONFIGURED', extensionIds: [] }
const signal = { ls: new Set(), subscribe(l) { this.ls.add(l); return () => this.ls.delete(l) } }
const makeRun = async (id) => { const links = new RunWorkspaceSkills({ runId: id, materializer, skillService, planRequests: planExposedWorkspaceSkillRequests, logger: quiet }); await links.acquire({ workingDirectory: ws, requests: exposedWorkspaceSkillRequests(skillService.resolveConfiguredSkillBindingsForAgent(definition)), workspaceCollisionPolicy: 'fail', assertPreparing: () => {} })
  const run = { runId: id, config: { agentDefinitionId: 'a', memoryDir: path.join(root, 'mem') }, isActive: () => true, getStatusSnapshot: () => ({ status: 'running' }), applyDefinitionSkills: (d) => links.addFrom(d), notices: [],
    postUserMessage: async (m, o) => { run.notices.push(m.content); log('NOTICE', JSON.stringify(m.content.split('\n').slice(2, 7).join(' | ').replaceAll(root, ''))); setTimeout(() => o.lifecycleObserver({ kind: 'forwarded' }), 5); return { accepted: true } } }; return { run, links } }
const notices = createSkillUpdateNotices({ agentDefinitionService: { getAgentDefinitionById: async () => ({ ...definition }) }, definitionChanges: signal, integrationRunAccess: null, skillService })
const link = path.join(ws, '.claude/skills/greeter'); const look = (n) => { let r; try { r = fs.readFileSync(path.join(link, 'SKILL.md'), 'utf8').split('\n').at(-2) } catch (e) { r = e.code } let l = true; try { fs.lstatSync(link) } catch { l = false } log('state', n, '| link exists', l, '| reads', r) }
const wait = (ms) => new Promise((r) => setTimeout(r, ms)); const changed = async (dirs) => { reload(); await notices.service.onDefinitionsChanged(); await notices.service.onSkillFoldersChanged(dirs ?? (kit ?? []).map((s) => s.rootPath)) }
const step = async (n, f, ms = 4500) => { console.log(`--- ${n}`); await f(); await wait(ms); look(n) }
const installer = new ExtensionPackageInstaller(fetch); const swap = async (text, folder) => { const staged = `${pkg}.new`; fs.rmSync(staged, { recursive: true, force: true }); writePkg(staged, text, folder); await installer.swapIn(staged, pkg) }

const { run, links } = await makeRun('r1'); notices.service.runPublished(run, 'new'); await wait(300)
await step('tick, extension not installed', async () => { definition.extensionIds = ['greeter']; await notices.service.onDefinitionsChanged() }, 300)
await step('install', async () => { await swap('version 1'); await changed() })
await step('update, same content', async () => { await swap('version 1'); await changed() })
await step('update, new text', async () => { await swap('version 2'); await changed() })
await step('update, reload comes 3 s after the swap', async () => { await swap('version 3'); await wait(3000); await changed() })
await step('off', async () => { kit = null; await notices.service.onDefinitionsChanged() })
await step('on', async () => { await changed() })
await step('remove', async () => { fs.rmSync(path.dirname(pkg), { recursive: true }); await changed() })
await step('install again', async () => { fs.mkdirSync(path.dirname(pkg), { recursive: true }); await swap('version 4'); await changed() })
await step('update that moves the skill to another folder', async () => { await swap('version 5', 'greeter-2'); await changed() })
await step('the same, told old and new folders', async () => { await swap('version 6', 'greeter-3'); const old = kit.map((s) => s.rootPath); reload(); await notices.service.onDefinitionsChanged(); await notices.service.onSkillFoldersChanged([...old, ...kit.map((s) => s.rootPath)]) })
await step('untick', async () => { definition.extensionIds = []; await notices.service.onDefinitionsChanged() })
definition.extensionIds = ['greeter']; await notices.service.onDefinitionsChanged(); await wait(100)
await step('remove, then the run is released', async () => { fs.rmSync(path.dirname(pkg), { recursive: true }); await changed(); notices.service.runReleased(run); await links.release().then(() => log('release', 'ok'), (e) => log('release failed', e.message, e.errors?.map((x) => x.message))) }, 300)
await step('a new run while it is not installed', async () => { const n = await makeRun('r2'); await n.links.release() }, 100)
await notices.close(); fs.rmSync(root, { recursive: true, force: true }); process.exit(0)
