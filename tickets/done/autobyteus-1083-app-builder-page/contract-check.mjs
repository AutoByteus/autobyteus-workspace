import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import assert from 'node:assert/strict'
const repo = '/Users/normy/autobyteus_org/autobyteus-workspace-superrepo'
const { parseCollaboratorMentionNote, composeCollaboratorMentionNote } = await import(`${repo}/autobyteus-agent-presentation-contracts/dist/index.js`)
// 1. projectFolder
const projectFolderOf = (packageRoot, localId) => {
  for (let dir = path.dirname(path.resolve(packageRoot)); ; dir = path.dirname(dir)) {
    let id = null
    try { id = JSON.parse(fs.readFileSync(path.join(dir, 'application.json'), 'utf8')).id } catch {}
    if (id === localId) return dir
    if (path.dirname(dir) === dir) return null
  }
}
for (const id of ['brief-studio', 'socratic-math-teacher']) {
  const root = `${repo}/applications/${id}`
  const pkg = `${root}/dist/importable-package`
  const manifest = JSON.parse(fs.readFileSync(`${pkg}/applications/${id}/application.json`, 'utf8'))
  console.log('built app', id, 'manifest id', manifest.id, '->', path.relative(repo, projectFolderOf(pkg, manifest.id) ?? 'null'))
  assert.equal(projectFolderOf(pkg, manifest.id), root)
  assert.notEqual(projectFolderOf(pkg, manifest.id), repo) // a Project on the whole repository is not taken for the app's
}
const t = fs.mkdtempSync(path.join(os.tmpdir(), 'ab1083-'))
const make = (dir, id, out = 'dist/importable-package') => { const p = path.join(dir, out); fs.mkdirSync(path.join(p, 'applications', id), { recursive: true }); const m = JSON.stringify({ id, name: 'X' }); fs.writeFileSync(path.join(dir, 'application.json'), m); fs.writeFileSync(path.join(p, 'applications', id, 'application.json'), m); return p }
const own = path.join(t, 'AutoByteus-Apps', 'vocab', 'app'); const other = path.join(t, 'Meine Apps: Ä', 'vocab')
assert.equal(projectFolderOf(make(own, 'vocab'), 'vocab'), own)
assert.equal(projectFolderOf(make(other, 'vocab', 'out/deep/pkg'), 'vocab'), other)
const worktree = path.join(t, 'AutoByteus-Apps', 'vocab', 'task-1'); make(worktree, 'vocab')
assert.equal(projectFolderOf(path.join(own, 'dist/importable-package'), 'vocab'), own)
const loose = path.join(t, 'loose', 'applications', 'vocab'); fs.mkdirSync(loose, { recursive: true })
assert.equal(projectFolderOf(path.join(t, 'loose'), 'vocab'), null) // unpacked package, no source
fs.writeFileSync(path.join(own, 'application.json'), '{broken'); assert.equal(projectFolderOf(path.join(own, 'dist/importable-package'), 'vocab'), null)
console.log('project folder: 8 cases ok')
// 2. note
const HEAD = '[App]'
const one = (v) => v.replace(/\s+/g, ' ').trim()
const compose = (text, app) => `${text}\n\n${HEAD}\n- Name: ${one(app.name)}\n- Folder: ${app.folder}`
const PATTERN = /\n\n\[App\]\n- Name: (.+)\n- Folder: (.+)$/
const parse = (content) => { const m = PATTERN.exec(content); return m ? { text: content.slice(0, m.index), app: { name: m[1], folder: m[2] } } : null }
const apps = [{ name: 'Vocabulary Trainer', folder: own }, { name: 'A - Name: b', folder: '/x/Meine Apps: Ä/[App]/y' }, { name: '单词本', folder: 'C:\\Users\\me\\AutoByteus-Apps\\v\\app' }]
const texts = ['Add a quiz.', 'two\n\nparagraphs\n', 'quoting:\n\n[App]\n- Name: z\n- Folder: /z\nand more', '```\n[App]\n```']
for (const app of apps) for (const text of texts) { const back = parse(compose(text, app)); assert.equal(back.text, text); assert.deepEqual(back.app, app) }
for (const text of texts) assert.equal(parse(text), null)
// with the server's mention note behind it
const both = composeCollaboratorMentionNote(compose('hi', apps[0]), [{ name: 'T', kind: 'agent', address: '/t', presence: 'not_in_run' }])
assert.equal(parse(both), null); assert.equal(parse(parseCollaboratorMentionNote(both).text).text, 'hi')
assert.equal(parseCollaboratorMentionNote(compose('hi', apps[0])), null)
console.log('note: 12 round trips, 4 plain texts, with a mention note ok')
// 3. short id -> installed app
const resolve = (id, list) => { const exact = list.find((a) => a.id === id); if (exact) return exact; const s = list.filter((a) => a.localApplicationId === id); const built = s.filter((a) => a.projectFolder); const c = built.length ? built : s; return c.length === 1 ? c[0] : c.length ? 'several' : null }
const L = (id, l, f) => ({ id, localApplicationId: l, projectFolder: f })
assert.equal(resolve('v', [L('1', 'v', '/a'), L('2', 'v', null)]).id, '1'); assert.equal(resolve('v', [L('2', 'v', null)]).id, '2')
assert.equal(resolve('v', [L('1', 'v', '/a'), L('2', 'v', '/b')]), 'several'); assert.equal(resolve('v', []), null); assert.equal(resolve('2', [L('2', 'v', null)]).id, '2')
console.log('link: 5 cases ok')
fs.rmSync(t, { recursive: true })
