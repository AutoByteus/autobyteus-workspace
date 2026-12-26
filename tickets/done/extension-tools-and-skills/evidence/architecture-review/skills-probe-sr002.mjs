// SR-002: the kits hold skill FOLDERS and SkillService loads them at every resolve. The built server's own classes, a stand-in kit source.
// usage: node skills-probe-sr002.mjs <autobyteus-server-ts dir>. Works only in a new temp folder; it starts no agent.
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
let kit = null // Agent Kits stand-in: folders { name, rootPath }; replaced only by reload(); opens no SKILL.md
const loader = new SkillLoader(); const reload = () => { const base = path.join(pkg, 'skills'); kit = fs.existsSync(base) ? fs.readdirSync(base).filter((f) => fs.existsSync(path.join(base, f, 'SKILL.md'))).map((f) => ({ name: f, rootPath: path.join(base, f) })) : null }
class KitSkillService extends SkillService { resolveConfiguredSkillBindingsForAgent(d) { const b = super.resolveConfiguredSkillBindingsForAgent(d); const taken = new Set(b.map((x) => x.kind === 'resolved' ? x.skill.name : x.name)); return [...b, ...(d?.extensionIds?.includes('greeter') ? (kit ?? []) : []).flatMap((f) => { try { const k = loader.loadSkill(f.rootPath, true); if (k.name === f.name) return [k]; leftOut.push('name'); return [] } catch (e) { leftOut.push('unreadable'); return [] } }).filter((s) => !taken.has(s.name)).map((skill) => ({ kind: 'resolved', skill }))] } }
const leftOut = []
const skillService = new KitSkillService({ config, isRuntimeDefaultSkillFolder: () => false })
const quiet = { warn: (...a) => log('warn', a.join(' ').slice(0, 220)) }; const t0 = Date.now(); const log = (k, ...a) => console.log(`${String(Date.now() - t0).padStart(6)} ${k}:`, ...a)
const shares = { list: () => [], shareOf: () => null, of: () => null, onChanged: () => () => {}, watch: () => () => {} }
const materializer = new WorkspaceSkillMaterializer({ runtimeLabel: 'Probe', workspaceSkillsRootSegments: ['.claude', 'skills'] }, { logger: quiet, fileShares: () => new Proxy(shares, { get: (t, k) => t[k] ?? (() => null) }) })
const definition = { id: 'a', name: 'a', skillNames: ['own'], skillScope: 'CONFIGURED', extensionIds: [] }
const signal = { ls: new Set(), subscribe(l) { this.ls.add(l); return () => this.ls.delete(l) } }
const makeRun = async (id) => { const links = new RunWorkspaceSkills({ runId: id, materializer, skillService, planRequests: planExposedWorkspaceSkillRequests, logger: quiet }); await links.acquire({ workingDirectory: ws, requests: exposedWorkspaceSkillRequests(skillService.resolveConfiguredSkillBindingsForAgent(definition)), workspaceCollisionPolicy: 'fail', assertPreparing: () => {} })
  const run = { runId: id, config: { agentDefinitionId: 'a', memoryDir: path.join(root, 'mem') }, isActive: () => true, getStatusSnapshot: () => ({ status: 'running' }), applyDefinitionSkills: (d) => links.addFrom(d), notices: [],
    postUserMessage: async (m, o) => { run.notices.push(m.content); if (run.notices.length < 40) log('NOTICE', JSON.stringify(m.content.split('\n').slice(2, 7).join(' | ').replaceAll(root, ''))); setTimeout(() => o.lifecycleObserver({ kind: 'forwarded' }), 5); return { accepted: true } } }; return { run, links } }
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
await step('update that moves the skill to another folder (breaks the folder rule)', async () => { await swap('version 5', 'greeter-2'); await changed(); log('left out', leftOut.splice(0).join(',')) })
await step('back under its own name', async () => { await swap('version 6'); await changed() })
// Another change (any saved agent, another extension's reload) resolves every run's skills between the two renames of an update's swap.
const fsp = (await import('node:fs/promises')).default; const rename = fsp.rename
await step('a definition change exactly between the two renames', async () => { fsp.rename = async (x, y) => { await rename(x, y); if (x === pkg) { leftOut.length = 0; await notices.service.onDefinitionsChanged(); log('between the renames, left out', leftOut.join(',') || 'none') } }; await swap('version 7'); fsp.rename = rename; await changed() })
await step('200 swaps while changes come without a pause', async () => { let on = true, passes = 0, gap = 0; const before = run.notices.length; leftOut.length = 0
  const storm = (async () => { while (on) { await notices.service.onDefinitionsChanged(); passes++; await new Promise((r) => setImmediate(r)) } })()
  fsp.rename = async (x, y) => { const s = performance.now(); await rename(x, y); if (x !== pkg) gap = Math.max(gap, performance.now() - s) }
  for (let i = 0; i < 200; i++) { await swap('version 7'); await new Promise((r) => setTimeout(r, 2)) } on = false; await storm; fsp.rename = rename
  log('passes', passes, '| longest second rename ms', gap.toFixed(2), '| resolves that found no folder', leftOut.length, '| notices', run.notices.length - before); await changed() })
await step('untick', async () => { definition.extensionIds = []; await notices.service.onDefinitionsChanged() })
definition.extensionIds = ['greeter']; await notices.service.onDefinitionsChanged(); await wait(100)
await step('remove, then the run is released', async () => { fs.rmSync(path.dirname(pkg), { recursive: true }); await changed(); notices.service.runReleased(run); await links.release().then(() => log('release', 'ok'), (e) => log('release failed', e.message, e.errors?.map((x) => x.message))) }, 300)
await step('a new run while it is not installed', async () => { const n = await makeRun('r2'); await n.links.release() }, 100)
await notices.close(); fs.rmSync(root, { recursive: true, force: true }); process.exit(0)
