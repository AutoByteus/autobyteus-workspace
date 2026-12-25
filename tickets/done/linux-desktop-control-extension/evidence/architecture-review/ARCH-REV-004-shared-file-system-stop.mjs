import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
const { createSharedFileSystem } = await import('/tmp/shared-file-system.mjs')
for (const share of [null, true]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ab60-r4-')); if (share) fs.writeFileSync(path.join(dir,'share.json'), JSON.stringify({ name:'ab60-review-none', folder: dir, disk:null, secret:'x'.repeat(48) }))
  const part = createSharedFileSystem(); const t = Date.now(); let r
  const ctx = { dir, shortDir: path.join(dir,'s'), platform:'linux-x64', log:(l)=>console.log('  log', l), sharesChanged: async()=>{}, ownNodes:{ list: async()=>[], ask: async()=>null, open: async()=>null } }
  try { r = await part.stop(ctx, Object.freeze({ removing: true })); r = 'resolved' } catch (e) { r = 'threw ' + e.message }
  console.log(share ? 'with a share record' : 'no records', r, Date.now()-t, 'ms', fs.readdirSync(dir)); fs.rmSync(dir,{recursive:true}) }
process.exit(0)
