// The stored accounts file (design-spec.md, Data Contract), walked through its main flows. Invented accounts, a temporary folder, no
// vendor program. The answers have the shapes recorded in evidence/account-identity (E-28) and Codex's own schema (E-34).
// Run: node accounts-file-walk.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict'; import { randomUUID } from 'node:crypto'

// --- Per provider: what its program answers -> what that provider's identity is -----------------------------------------
const strategies = {
  claude_agent_sdk: { fields: ['email', 'organization'], read: (a) => a.loggedIn && a.email ? { email: a.email, organization: a.orgName } : null },
  codex_app_server: { fields: ['email', 'workspace'], read: (a) => a.account?.email ? { email: a.account.email, workspace: a.account.workspaceName } : null },
  grok_build: { fields: ['email'], read: (a) => { const m = /Logged in as (\S+@\S+)/.exec(a); return m && { email: m[1] } } },
  antigravity_cli: { fields: ['email'], read: (a) => { const m = /Signed in as (\S+@\S+)/.exec(a); return m && { email: m[1] } } },
}
// --- Shared, no branch per provider --------------------------------------------------------------------------------------
const clean = (kind, raw) => { // only that provider's own fields; one without a value is left out
  if (!raw || typeof raw.email !== 'string' || !raw.email) return undefined
  return Object.fromEntries(strategies[kind].fields.filter((f) => typeof raw[f] === 'string' && raw[f]).map((f) => [f, raw[f]]))
}
const same = (kind, a, b) => Boolean(a && b) && strategies[kind].fields.every((f) => f === 'email' ? a.email.toLowerCase() === b.email.toLowerCase() : a[f] === b[f])
const shown = (identity) => ({ email: identity?.email ?? null, organization: identity?.organization ?? identity?.workspace ?? null })

const uuid = /^[0-9a-f-]{36}$/
class Accounts {
  constructor(root) { this.root = root; this.file = path.join(root, 'accounts.json'); this.memory = new Map() }
  // In memory only, per line: the sign-in revision, and whether an identity was read since the last sign-in there.
  line(kind, id) { const key = `${kind}/${id}`; if (!this.memory.has(key)) this.memory.set(key, { signInRevision: 0, unread: false }); return this.memory.get(key) }
  environmentOf(kind, id) { return { accountId: id, identityId: this.entry(kind).accounts.find((a) => a.id === id)?.identityId, signInRevision: this.line(kind, id).signInRevision } }
  signInEnded(kind, id) { const l = this.line(kind, id); l.signInRevision += 1; l.unread = true }
  isCurrent(kind, process) { return this.entry(kind).activeAccountId === process.accountId && this.line(kind, process.accountId).signInRevision === process.signInRevision }
  mode(kind) { // what the row offers here
    try { this.entry(kind) } catch { return 'UNREADABLE' }
    return this.load() === null && Object.keys(strategies).some((k) => this.hasAdded(k)) ? 'OWN_ONLY' : 'SEVERAL'
  }
  hasAdded(kind) { try { return fs.readdirSync(path.join(this.root, kind)).some((n) => uuid.test(n) && !fs.existsSync(path.join(this.root, kind, `${n}.pending`))) } catch { return false } }
  load() { if (!fs.existsSync(this.file)) return {}; try { return JSON.parse(fs.readFileSync(this.file, 'utf8')).runtimes ?? null } catch { return null } }
  entry(kind) {
    const all = this.load(); const own = { activeAccountId: 'default', accounts: [{ id: 'default' }] }
    const raw = all === null ? null : all[kind] ?? own
    const ids = Array.isArray(raw?.accounts) ? raw.accounts.map((a) => a?.id) : []
    const ok = raw && ids[0] === 'default' && ids.slice(1).every((i) => uuid.test(i)) && new Set(ids).size === ids.length && ids.includes(raw.activeAccountId)
    if (!ok) { if (this.hasAdded(kind)) throw new Error('ACCOUNTS_UNREADABLE'); return own }
    return { activeAccountId: raw.activeAccountId, accounts: raw.accounts.map((a) => ({ id: a.id, ...(uuid.test(a.identityId) && clean(kind, a.identity) && { identityId: a.identityId, identity: clean(kind, a.identity) }) })) } // both or neither
  }
  save(kind, entry) {
    const all = this.load()
    if (all === null && Object.keys(strategies).some((k) => this.hasAdded(k))) throw new Error('ACCOUNTS_UNREADABLE')
    const temp = `${this.file}.${randomUUID()}`; fs.writeFileSync(temp, JSON.stringify({ runtimes: { ...(all ?? {}), [kind]: entry } }, null, 2), { mode: 0o600 }); fs.renameSync(temp, this.file)
  }
  // Answers the identity id the reading stands for, or undefined. `environment` is the one the reading was made in.
  record(kind, id, answer, environment = this.environmentOf(kind, id)) {
    const now = clean(kind, strategies[kind].read(answer)); const e = this.entry(kind); const a = e.accounts.find((x) => x.id === id); const l = this.line(kind, id)
    const signedIn = Boolean(now) || answer.loggedIn === true || Boolean(answer.account)
    if (environment.signInRevision !== l.signInRevision) return now && same(kind, a.identity, now) ? a.identityId : undefined // it began before a sign-in
    if (!signedIn) return undefined
    if (!now) { if (!l.unread) return a.identityId; l.unread = false; if (a.identity) { delete a.identity; delete a.identityId; this.save(kind, e) } return undefined }
    l.unread = false
    const isNew = !same(kind, a.identity, now); if (isNew) a.identityId = randomUUID()
    a.identity = now; this.save(kind, e); if (isNew) l.signInRevision += 1 // only once it is saved (AR-019)
    return a.identityId
  }
  add(kind, answer) {
    const now = clean(kind, strategies[kind].read(answer)); const e = this.entry(kind); const known = e.accounts.find((a) => same(kind, a.identity, now))
    if (known) return { already: known.id }
    const id = randomUUID(); fs.mkdirSync(path.join(this.root, kind, id), { recursive: true })
    e.accounts.push({ id, ...(now && { identityId: randomUUID(), identity: now }) }); this.save(kind, e); return { added: id }
  }
  use(kind, id) { const e = this.entry(kind); assert(e.accounts.some((a) => a.id === id)); e.activeAccountId = id; this.save(kind, e) }
  remove(kind, id) { const e = this.entry(kind); assert(id !== 'default' && id !== e.activeAccountId, 'refused'); e.accounts = e.accounts.filter((a) => a.id !== id); fs.rmSync(path.join(this.root, kind, id), { recursive: true }); this.save(kind, e) }
  card(kind, identityId) { const e = this.entry(kind); const a = e.accounts.find((x) => x.identityId === identityId); return identityId && e.accounts.length > 1 && a ? shown(a.identity).email : null }
}
const claude = (email, orgName) => ({ loggedIn: true, email, orgName, orgId: 'x', subscriptionType: 'max' })
const codex = (email, workspaceName = null) => ({ account: { type: 'chatgpt', email, planType: 'pro', workspaceName } })
const fresh = () => new Accounts(fs.mkdtempSync(path.join(os.tmpdir(), 'accounts-walk-')))
const made = []; const check = (name, run) => { const s = fresh(); made.push(s.root); run(s); console.log('ok   ' + name) }

check('one account: no file needed; his own is in use', (s) => { assert.equal(s.entry('grok_build').activeAccountId, 'default'); assert(!fs.existsSync(s.file)) })
check('each provider keeps only its own fields', (s) => {
  s.record('claude_agent_sdk', 'default', claude('alex@gmail.com', 'Personal')); s.record('codex_app_server', 'default', codex('alex@gmail.com'))
  s.record('grok_build', 'default', 'Logged in as alex@gmail.com'); s.record('antigravity_cli', 'default', 'Signed in as alex@gmail.com (Google OAuth)')
  s.use('codex_app_server', s.add('codex_app_server', codex('alex@gmail.com', 'Northwind')).added)
  const all = s.load(); const keys = (k) => all[k].accounts.map((a) => Object.keys(a.identity).join('+'))
  assert.deepEqual([keys('claude_agent_sdk'), keys('codex_app_server'), keys('grok_build'), keys('antigravity_cli')], [['email+organization'], ['email', 'email+workspace'], ['email'], ['email']])
  assert(!/null|orgId|planType|subscription/.test(fs.readFileSync(s.file, 'utf8')))
  console.log(fs.readFileSync(s.file, 'utf8'))
})
check('same email: another organization or workspace is another account; the same one is refused', (s) => {
  s.record('claude_agent_sdk', 'default', claude('alex@gmail.com', 'Personal')); assert(s.add('claude_agent_sdk', claude('alex@gmail.com', 'Northwind')).added); assert(s.add('claude_agent_sdk', claude('Alex@gmail.com', 'Personal')).already)
  s.record('grok_build', 'default', 'Logged in as alex@gmail.com'); assert.equal(s.add('grok_build', 'Logged in as alex@gmail.com').already, 'default')
})
check('add never changes the account in use; switch and remove', (s) => {
  const k = 'codex_app_server'; s.record(k, 'default', codex('a@x.example')); const { added } = s.add(k, codex('b@x.example')); assert.equal(s.entry(k).activeAccountId, 'default')
  s.use(k, added); assert.throws(() => s.remove(k, added)); assert.throws(() => s.remove(k, 'default')); s.use(k, 'default'); s.remove(k, added); assert.equal(s.entry(k).accounts.length, 1)
})
check('a card names the failed account; never another one after the line changed', (s) => {
  const k = 'claude_agent_sdk'; s.record(k, 'default', claude('a@x.example', 'P')); s.add(k, claude('b@x.example', 'P')); const failed = s.entry(k).accounts[0].identityId
  assert.equal(s.card(k, failed), 'a@x.example'); s.record(k, 'default', claude('A@x.example', 'P')); assert.ok(s.card(k, failed)); s.record(k, 'default', claude('c@x.example', 'P')); assert.equal(s.card(k, failed), null)
})
check('signed in without an email, or signed out: the last known stays', (s) => { const k = 'codex_app_server'; s.record(k, 'default', codex('a@x.example')); s.record(k, 'default', codex(null)); s.record(k, 'default', { account: null }); assert.equal(s.entry(k).accounts[0].identity.email, 'a@x.example') })
check('a damaged identity is ignored; the choice still counts', (s) => { const k = 'grok_build'; s.record(k, 'default', 'Logged in as a@x.example'); const { added } = s.add(k, 'Logged in as b@x.example'); s.use(k, added); const all = s.load(); all[k].accounts[1].identity = 7; all[k].accounts[0].identity.workspace = 'foreign'; fs.writeFileSync(s.file, JSON.stringify({ runtimes: all })); const e = s.entry(k); assert.equal(e.activeAccountId, added); assert.equal(e.accounts[1].identity, undefined); assert.equal(e.accounts[1].identityId, undefined); assert.deepEqual(Object.keys(e.accounts[0].identity), ['email']) })
check('no id before an identity: a failure before the first reading never gets a name (AR-015)', (s) => {
  const k = 'claude_agent_sdk'; const failed = s.environmentOf(k, 'default').identityId; assert.equal(failed, undefined) // his first agent starts, on a@
  s.record(k, 'default', { loggedIn: false }); s.record(k, 'default', claude('b@x.example', 'P')); s.add(k, claude('a@x.example', 'P')); assert.equal(s.card(k, failed), null)
  const all = s.load(); const old = randomUUID(); all[k].accounts[0] = { id: 'default', identityId: old }; fs.writeFileSync(s.file, JSON.stringify({ runtimes: all })) // an id alone in the file counts as none
  s.record(k, 'default', claude('b@x.example', 'P')); assert.equal(s.card(k, old), null)
})
check('sign in on a line: every process started before it is no longer current, whoever signed in (AR-014)', (s) => {
  const k = 'codex_app_server'; s.record(k, 'default', codex('a@x.example')); const { added } = s.add(k, codex('c@x.example')); const running = s.environmentOf(k, 'default'); const other = s.environmentOf(k, added); assert(s.isCurrent(k, running))
  s.signInEnded(k, 'default'); assert(!s.isCurrent(k, running)); s.record(k, 'default', codex('b@x.example')); assert(!s.isCurrent(k, running)); assert(s.isCurrent(k, s.environmentOf(k, 'default')))
  assert.equal(s.card(k, running.identityId), null); assert.notEqual(s.environmentOf(k, 'default').identityId, running.identityId)
  const again = s.environmentOf(k, 'default'); s.signInEnded(k, 'default'); s.record(k, 'default', codex('b@x.example')); assert(!s.isCurrent(k, again)); assert.equal(s.card(k, again.identityId), 'b@x.example') // the same account: moved, name kept
  s.use(k, added); assert(s.isCurrent(k, other)) // another line is untouched
})
check('his own sign-in changed in a terminal outside: noticed at the next reading, then the same rule', (s) => {
  const k = 'grok_build'; s.record(k, 'default', 'Logged in as a@x.example'); const running = s.environmentOf(k, 'default'); s.record(k, 'default', 'Logged in as a@x.example'); assert(s.isCurrent(k, running)); s.record(k, 'default', 'Logged in as b@x.example'); assert(!s.isCurrent(k, running))
})
check('a reading that began before a sign-in records nothing', (s) => {
  const k = 'codex_app_server'; s.record(k, 'default', codex('a@x.example')); const before = s.environmentOf(k, 'default'); s.signInEnded(k, 'default'); const id = s.record(k, 'default', codex('b@x.example'))
  assert.equal(s.record(k, 'default', codex('a@x.example'), before), undefined); assert.equal(s.entry(k).accounts[0].identity.email, 'b@x.example'); assert.equal(s.record(k, 'default', codex('b@x.example'), before), id)
})
check('a sign-in whose email is not reported: the old email goes, for it can be somebody else', (s) => {
  const k = 'codex_app_server'; s.record(k, 'default', codex('a@x.example')); s.add(k, codex('c@x.example')); const old = s.environmentOf(k, 'default').identityId; s.signInEnded(k, 'default'); s.record(k, 'default', codex(null)); assert.equal(s.entry(k).accounts[0].identity, undefined); assert.equal(s.card(k, old), null)
})
check('what the row offers with a damaged file (AR-016)', (s) => {
  fs.writeFileSync(s.file, '{'); assert.equal(s.mode('codex_app_server'), 'SEVERAL') // nothing of his to lose: the next write starts anew
  s.record('grok_build', 'default', 'Logged in as a@x.example'); s.add('codex_app_server', codex('b@x.example')); fs.writeFileSync(s.file, '{')
  assert.equal(s.mode('codex_app_server'), 'UNREADABLE'); assert.equal(s.mode('grok_build'), 'OWN_ONLY')
  const running = s.environmentOf('grok_build', 'default'); for (let i = 0; i < 3; i++) assert.throws(() => s.record('grok_build', 'default', 'Logged in as a@x.example')); assert(s.isCurrent('grok_build', running)) // unsaved: nobody is moved
})
check('one provider\'s damaged entry stops only that provider', (s) => { s.add('claude_agent_sdk', claude('a@x.example', 'P')); s.add('codex_app_server', codex('a@x.example')); const all = s.load(); all.claude_agent_sdk.activeAccountId = 'gone'; fs.writeFileSync(s.file, JSON.stringify({ runtimes: all })); assert.throws(() => s.entry('claude_agent_sdk'), /UNREADABLE/); assert.equal(s.entry('codex_app_server').accounts.length, 2) })
check('a damaged file: only his own accounts -> agents run and the file starts anew; with an added one -> refused, left as it is', (s) => {
  fs.writeFileSync(s.file, '{'); s.record('grok_build', 'default', 'Logged in as a@x.example'); assert.equal(s.entry('grok_build').accounts[0].identity.email, 'a@x.example')
  s.add('codex_app_server', codex('b@x.example')); fs.writeFileSync(s.file, '{'); assert.throws(() => s.entry('codex_app_server'), /UNREADABLE/); assert.equal(s.entry('grok_build').activeAccountId, 'default'); assert.throws(() => s.record('grok_build', 'default', 'Logged in as a@x.example')); assert.equal(fs.readFileSync(s.file, 'utf8'), '{')
})
for (const root of made) fs.rmSync(root, { recursive: true })
