import {execSync} from 'node:child_process'; import path from 'node:path'; import {createRequire} from 'node:module';
const root=process.argv[2]; const req=createRequire(root+'/autobyteus-web/package.json'); const ts=req('typescript');
const files=rev=>execSync(`git -C ${root} ls-tree -r --name-only ${rev} autobyteus-web autobyteus-application-frontend-sdk/src autobyteus-application-sdk-contracts/src`,{maxBuffer:1e9}).toString().split('\n').filter(f=>/\.(ts|vue|mts)$/.test(f)&&!/__tests__|\.spec\.|\/tests\/|\.d\.ts/.test(f));
function graph(rev){const fs=files(rev),set=new Set(fs),g=new Map();
 const cat=execSync(`git -C ${root} cat-file --batch`,{input:fs.map(f=>rev+':'+f).join('\n')+'\n',maxBuffer:2e9});let o=0;
 for(const f of fs){const nl=cat.indexOf(10,o);const size=+cat.slice(o,nl).toString().split(' ').pop();let src=cat.slice(nl+1,nl+1+size).toString();o=nl+2+size;
  if(f.endsWith('.vue'))src=[...src.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
  const out=new Set();const sf=ts.createSourceFile(f+'.ts',src,99,true);
  const add=s=>{let b=s.startsWith('~/')||s.startsWith('@/')?'autobyteus-web/'+s.slice(2):s.startsWith('.')?path.join(path.dirname(f),s):null;if(!b)return;b=b.replace(/\.js$/,'');for(const c of[b,b+'.ts',b+'.vue',b+'/index.ts'])if(set.has(c)){out.add(c);return}};
  (function v(n){if((ts.isImportDeclaration(n)||ts.isExportDeclaration(n))&&n.moduleSpecifier)add(n.moduleSpecifier.text);else if(ts.isCallExpression(n)&&n.expression.kind===ts.SyntaxKind.ImportKeyword&&n.arguments[0]?.text)add(n.arguments[0].text);else if(ts.isImportTypeNode(n)&&n.argument.literal?.text)add(n.argument.literal.text);ts.forEachChild(n,v)})(sf);g.set(f,out)}
 return g}
function scc(g){let i=0;const ix=new Map(),lo=new Map(),st=[],on=new Set(),r=[];const go=v=>{ix.set(v,i);lo.set(v,i++);st.push(v);on.add(v);for(const w of g.get(v)??[]){if(!ix.has(w)){go(w);lo.set(v,Math.min(lo.get(v),lo.get(w)))}else if(on.has(w))lo.set(v,Math.min(lo.get(v),ix.get(w)))}if(lo.get(v)===ix.get(v)){const c=[];let w;do{w=st.pop();on.delete(w);c.push(w)}while(w!==v);if(c.length>1)r.push(c.sort())}};for(const v of g.keys())if(!ix.has(v))go(v);return r}
const a=graph('e19bc82c07'),b=graph('HEAD');const e=g=>new Set([...g].flatMap(([f,s])=>[...s].map(t=>f+' -> '+t)));const A=e(a),B=e(b);
console.log('files',a.size,b.size,'edges',A.size,B.size);for(const x of B)if(!A.has(x))console.log('+',x);for(const x of A)if(!B.has(x))console.log('-',x);
const sa=scc(a),sb=scc(b);console.log('sccs',sa.length,sb.length);const k=new Set(sa.map(String));for(const c of sb)if(!k.has(String(c)))console.log('NEW/CHANGED SCC',c.length,c.slice(0,30));
