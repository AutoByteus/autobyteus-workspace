import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'
const root = process.cwd(); let ts; for (const p of [path.join(root,'../package.json'), '/Users/normy/autobyteus_org/autobyteus-workspace-superrepo/autobyteus-server-ts/package.json']) { try { ts = createRequire(p)('typescript'); break } catch {} }
const files = []; const walk = (d) => { for (const e of fs.readdirSync(d,{withFileTypes:true})) { const p = path.join(d,e.name); e.isDirectory() ? walk(p) : p.endsWith('.ts') && files.push(p) } }; walk(root)
const mod = (f) => path.relative(root,f).split(path.sep)[0]; const edges = new Map()
for (const f of files) { const r = ts.preProcessFile(fs.readFileSync(f,'utf8'), true, true); for (const i of r.importedFiles) if (i.fileName.startsWith('.')) { const a = mod(f), b = mod(path.resolve(path.dirname(f), i.fileName)); if (a!==b && !a.endsWith('.ts')) { if(!edges.has(a)) edges.set(a,new Map()); edges.get(a).set(b,(edges.get(a).get(b)??0)+1) } } }
const add = (a,b)=>{ if(!edges.has(a)) edges.set(a,new Map()); edges.get(a).set(b,(edges.get(a).get(b)??0)+1) }
const path1 = (a,b)=>{ const q=[[a]], seen=new Set([a]); while(q.length){ const p=q.shift(); for(const n of edges.get(p.at(-1))?.keys()??[]) { if(n===b) return [...p,n].join(' -> '); if(!seen.has(n)){seen.add(n);q.push([...p,n])} } } return null }
const comps = ()=>{ const ns=[...edges.keys()], done=new Set(), out=[]; for(const n of ns){ if(done.has(n)) continue; const g=ns.filter(m=>m===n||(path1(n,m)&&path1(m,n))); g.forEach(x=>done.add(x)); if(g.length>1) out.push(g.sort()) } return out }
console.log('modules',edges.size,'files',files.length); const before=comps(); console.log('groups now', before.map(g=>g.length+': '+g.join(',')))
console.log('pairs', [...edges].flatMap(([a,m])=>[...m.keys()].filter(b=>a<b&&edges.get(b)?.has(a)).map(b=>a+'<->'+b)).join(' '))
for (const [a,b] of [['extensions','file-shares'],['node-https','remote-collaboration'],['extensions','agent-execution'],['extensions','agent-collaboration'],['extensions','remote-collaboration'],['node-https','agent-execution']]) console.log(a,'reaches',b,':',path1(a,b))
for (const [a,b] of [['file-shares','extensions'],['agent-collaboration','file-shares'],['remote-collaboration','file-shares'],['agent-execution','file-shares'],['remote-collaboration','node-https'],['api','file-shares'],['compositions','file-shares']]) add(a,b)
console.log('extensions out', [...(edges.get('extensions')?.keys()??[])], 'node-https out', [...(edges.get('node-https')?.keys()??[])])
console.log('groups after', comps().map(g=>g.length+': '+g.join(',')))
