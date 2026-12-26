// SR-002: the reviewer's module-graph.mjs with the planned edge turned round (skills -> extensions). usage: node module-graph-sr002.mjs <checkout> <rev>
import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process'; import path from 'node:path'
const [root, rev] = process.argv.slice(2)
const ts = createRequire(path.join(root, 'autobyteus-server-ts/package.json'))('typescript')
const SRC = 'autobyteus-server-ts/src/'
const files = execFileSync('git', ['-C', root, 'ls-tree','-r','--name-only',rev,SRC],{encoding:'utf8',maxBuffer:1<<30}).split('\n').filter(f=>/\.ts$/.test(f)); const set=new Set(files)
const blob = execFileSync('git',['-C',root,'cat-file','--batch'],{input:files.map(f=>`${rev}:${f}`).join('\n')+'\n',maxBuffer:1<<30}); let at=0; const fe=[]
for (const f of files){ const nl=blob.indexOf(10,at); const size=Number(blob.subarray(at,nl).toString().split(' ')[2]); const text=blob.subarray(nl+1,nl+1+size).toString(); at=nl+2+size
 const sf=ts.createSourceFile(f,text,ts.ScriptTarget.Latest,false)
 const add=(s,t)=>{ if(!s.startsWith('.'))return; const p=path.posix.join(path.posix.dirname(f),s).replace(/\.js$/,'.ts'); if(set.has(p)) fe.push([f.slice(SRC.length),p.slice(SRC.length),t]) }
 const v=n=>{ if((ts.isImportDeclaration(n)||ts.isExportDeclaration(n))&&n.moduleSpecifier) add(n.moduleSpecifier.text,'v'); else if(ts.isCallExpression(n)&&n.expression.kind===ts.SyntaxKind.ImportKeyword&&ts.isStringLiteral(n.arguments[0])) add(n.arguments[0].text,'d'); else if(ts.isImportTypeNode(n)) add(n.argument.literal.text,'t'); ts.forEachChild(n,v)}; v(sf)}
const mod=f=>f.split('/')[0]
const base=new Map(); for(const [a,b] of fe){const x=mod(a),y=mod(b); if(x!==y) (base.get(x)??base.set(x,new Set()).get(x)).add(y)}
const clone=g=>new Map([...g].map(([k,s])=>[k,new Set(s)]))
const reach=(g,s)=>{const seen=new Set(),st=[s],from=new Map(); while(st.length){const v=st.shift(); for(const w of g.get(v)??[]) if(!seen.has(w)){seen.add(w);from.set(w,v);st.push(w)}} return {seen,from}}
const pathTo=(g,a,b)=>{const {from,seen}=reach(g,a); if(!seen.has(b))return null; const p=[b]; let c=b; do{c=from.get(c);p.unshift(c)}while(c!==a&&c!==undefined); return p.join(' > ')}
const scc=g=>{const nodes=[...new Set([...g.keys(),...[...g.values()].flatMap(s=>[...s])])]; const r=new Map(nodes.map(n=>[n,reach(g,n).seen])); const done=new Set(),out=[]; for(const n of nodes){if(done.has(n))continue; const c=nodes.filter(m=>m===n||(r.get(n).has(m)&&r.get(m).has(n))); c.forEach(x=>done.add(x)); if(c.length>1)out.push(c)} return out}
const pairs=g=>[...g].flatMap(([a,s])=>[...s].filter(b=>a<b&&g.get(b)?.has(a)).map(b=>`${a}<->${b}`))
const rep=(n,g)=>{const s=scc(g);console.log(n,'cyclic groups',s.map(c=>c.length),'two-way pairs',pairs(g).length,'extensions in cycle',s.some(c=>c.includes('extensions')))}
rep('BASE',base)
for(const m of ['extensions','skills']) {console.log(m,'imports',[...(base.get(m)??[])].join(', ')); console.log(m,'imported by',[...base].filter(([,s])=>s.has(m)).map(([k])=>k).join(', '))}
for(const [a,b] of [['extensions','skills'],['skills','extensions'],['extensions','agent-tools'],['extensions','agent-execution'],['extensions','tool-list-updates'],['extensions','skill-update-notices'],['extensions','application-agent-tools'],['agent-execution','extensions'],['agent-tools','extensions']]) console.log(a,'->',b,':',pathTo(base,a,b))
const planned=[['agent-tools','extensions'],['agent-execution','extensions'],['tool-list-updates','extensions'],['skill-update-notices','extensions'],['skills','extensions'],['api','extensions'],['extensions','declared-agent-tools'],['application-agent-tools','declared-agent-tools'],['application-engine','declared-agent-tools'],['agent-execution','declared-agent-tools'],['agent-tools','declared-agent-tools']]
const g=clone(base); for(const [a,b] of planned){ (g.get(a)??g.set(a,new Set()).get(a)).add(b)}
rep('PLANNED',g); console.log('new pairs',pairs(g).filter(p=>!pairs(base).includes(p)).join('; ')||'none')
console.log('planned: extensions back to itself via skills:',[...g.get('skills')].map(n=>pathTo(g,n,'extensions')).filter(Boolean).sort((a,b)=>a.length-b.length)[0])
const g2=clone(g); g2.get('extensions').delete('skills'); rep('PLANNED without extensions->skills',g2)
// file level: does skills/loader.ts (and its closure) reach extensions?
const fg=new Map(); for(const [a,b] of fe)(fg.get(a)??fg.set(a,new Set()).get(a)).add(b)
console.log('file closure of skills/loader.ts:',[...reach(fg,'skills/loader.ts').seen].join(', ')); console.log('file closure of skills/domain/models.ts:',[...reach(fg,'skills/domain/models.ts').seen].join(', '))
console.log('file closure of all extensions files, modules:',[...new Set(files.map(f=>f.slice(SRC.length)).filter(f=>f.startsWith('extensions/')).flatMap(f=>[...reach(fg,f).seen].map(mod)))].join(', '))
// the design's end state: desktop-control and its composition removed
const h=clone(g); h.delete('desktop-control'); for(const s of h.values()) s.delete('desktop-control')
const b0=clone(base); b0.delete('desktop-control'); for(const s of b0.values()) s.delete('desktop-control')
rep('BASE minus desktop-control',b0); rep('END STATE',h)
const h2=clone(h); h2.get('extensions').delete('skills'); rep('END STATE without extensions->skills',h2)
for (const m of ['agent-tools','agent-execution','application-platform','computers']) console.log('skills >',m,'> extensions already at base:',pathTo(b0,'skills',m),'|',b0.get(m)?.has('extensions'))
