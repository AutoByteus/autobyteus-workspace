// Import trace of the phone page. Usage: node trace.mjs <webRoot> <depsRoot>
import fs from 'node:fs'; import path from 'node:path'; import {createRequire} from 'node:module';
const [root, deps] = process.argv.slice(2);
const req = createRequire(path.join(deps,'package.json'));
const ts = req('typescript');
const walk=(d)=>fs.existsSync(d)?fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>['__tests__','node_modules','.nuxt','dist'].includes(e.name)?[]:e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]):[];
const pascal=s=>s.split(/[-_/. ]/).filter(Boolean).map(x=>x[0].toUpperCase()+x.slice(1)).join('');
const comp=new Map(); for(const f of walk(path.join(root,'components')).filter(f=>f.endsWith('.vue'))){const rel=path.relative(path.join(root,'components'),f).replace(/\.vue$/,''); comp.set(path.basename(rel),f); comp.set(pascal(rel),f);}
const auto=new Map(); for(const dir of ['composables','stores','utils']) for(const f of walk(path.join(root,dir)).filter(f=>f.endsWith('.ts')&&!f.endsWith('.d.ts'))){for(const m of fs.readFileSync(f,'utf8').matchAll(/export (?:const|function|async function) (\w+)/g)) if(!auto.has(m[1])) auto.set(m[1],f);}
const res=(spec,from)=>{let b; if(/^[~@]\//.test(spec)) b=path.join(root,spec.slice(2)); else if(/^(~~|@@)\//.test(spec)) b=path.join(root,spec.slice(3)); else if(spec.startsWith('.')) b=path.resolve(path.dirname(from),spec); else return null; b=b.replace(/\?.*$/,''); for(const c of [b,b+'.ts',b+'.vue',b+'.mjs',b+'.js',b+'/index.ts',b.replace(/\.js$/,'.ts')]) if(fs.existsSync(c)&&fs.statSync(c).isFile()) return c; return null;};
const entries=['app.vue','error.vue','pages/mobile.vue',...fs.readdirSync(path.join(root,'plugins')).filter(f=>f.endsWith('.ts')).map(f=>'plugins/'+f),'middleware/mobileFeatureGate.global.ts'].map(f=>path.join(root,f));
const seen=new Map(entries.map(e=>[e,null])); const q=[...entries]; const docs=new Map();
while(q.length){const f=q.shift(); let src=fs.readFileSync(f,'utf8'); let tmpl='';
 if(f.endsWith('.vue')){tmpl=(src.match(/<template[\s\S]*<\/template>/)||[''])[0]; src=[...src.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');}
 if(!/\.(ts|vue|mjs|js)$/.test(f)) continue;
 const sf=ts.createSourceFile(f+'.ts',src,ts.ScriptTarget.Latest,true); const add=(t,names)=>{if(!t) return; if(t.includes('/graphql/')||t.includes('/generated/')){for(const n of names||['*']){const k=path.relative(root,t)+'#'+n; (docs.get(k)||docs.set(k,new Set()).get(k)).add(path.relative(root,f));}} if(!seen.has(t)){seen.set(t,f);q.push(t);}};
 const imported=new Set(); const ids=new Set();
 const v=n=>{ if((ts.isImportDeclaration(n)||ts.isExportDeclaration(n))&&n.moduleSpecifier){const c=n.importClause; if(c?.isTypeOnly||n.isTypeOnly) return; const el=c?.namedBindings&&ts.isNamedImports(c.namedBindings)?c.namedBindings.elements.filter(e=>!e.isTypeOnly):null; if(el&&!el.length&&!c.name) return; el?.forEach(e=>imported.add(e.name.text)); if(c?.name) imported.add(c.name.text); add(res(n.moduleSpecifier.text,f),el?.map(e=>(e.propertyName||e.name).text)); return;}
  if(ts.isCallExpression(n)&&n.expression.kind===ts.SyntaxKind.ImportKeyword&&n.arguments[0]&&ts.isStringLiteralLike(n.arguments[0])) add(res(n.arguments[0].text,f));
  if(ts.isIdentifier(n)) ids.add(n.text); ts.forEachChild(n,v);}; v(sf);
 for(const i of ids) if(!imported.has(i)&&auto.has(i)&&auto.get(i)!==f&&/^use[A-Z]/.test(i)) add(auto.get(i));
 for(const m of tmpl.matchAll(/<([A-Z]\w+|[a-z]+(?:-[a-z]+)+)/g)){const n=pascal(m[1]); if(!imported.has(n)&&comp.has(n)) add(comp.get(n));}}
const mode=process.argv[4]; if(mode==='why'){let f=path.join(root,process.argv[5]); while(f){console.log(path.relative(root,f)); f=seen.get(f);} } else {console.log('files',seen.size); for(const [k,s] of [...docs].sort()) console.log(k,'<-',[...s].join(', '));}
