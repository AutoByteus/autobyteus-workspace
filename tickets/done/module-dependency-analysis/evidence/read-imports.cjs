// Read-only investigation probe. Run at repository root; argument: absolute directory containing node_modules.
const fs = require('node:fs'), path = require('node:path').posix;
const { execFileSync } = require('node:child_process');
const load = require('node:module').createRequire(path.join(process.argv[2], 'package.json'));
const ts = load('typescript'), vue = load('vue/compiler-sfc');
const tracked = execFileSync('git',['ls-files','-z','--','autobyteus-*','applications'],{maxBuffer:32e6}).toString().split('\0').filter(Boolean).sort();
const manifest = tracked.filter(f=>f.endsWith('/package.json')&&!/(tickets|fixtures|tests|examples|node_modules)\//.test(f));
const scopes = new Map(), pkg = new Map();
for (const f of manifest) {
  const d=path.dirname(f), name=JSON.parse(fs.readFileSync(f)).name;
  if (name) pkg.set(name,d);
  if (d==='autobyteus-web/modules/electron') continue; // Nuxt module inside web
  const root=tracked.some(p=>p.startsWith(d+'/src/')) ? d+'/src':d;
  scopes.set(root,[]);
}
scopes.set('autobyteus-server-ts/docker/starter',[]);
const source=new Map(), roots=[...scopes.keys()].sort((a,b)=>b.length-a.length);
for (const f of tracked) {
  if(!/\.(?:[cm]?[jt]sx?|vue)$/.test(f)||/(?:\.d\.[cm]?ts|\.(?:spec|test)\.[^/]+)$/.test(f)||
    /\/(?:__tests__|tests?|__mocks__|tickets|dist|test-support|ui-prototypes|scripts|dist-scripts|build|fixtures)\//.test(f)||
    /\/(?:.*\.config|codegen)\.[^/]+$/.test(f)) continue;
  const root=roots.find(d=>f.startsWith(d+'/'));
  if (!root) continue;
  scopes.get(root).push(f.slice(root.length+1)); source.set(f,root);
}
const records=[], external=new Set(), issues=[], cross=[];
function scan(f,text,offset=0,kind) {
  const file=ts.createSourceFile(f,text,ts.ScriptTarget.Latest,true,kind);
  if(file.parseDiagnostics.length) throw Error(f+' '+file.parseDiagnostics[0].messageText);
  const scope=source.get(f), rel=f.slice(scope.length+1);
  function add(n,target,k) {
    const line=offset+1+file.getLineAndCharacterOfPosition(n.getStart(file)).line;
    if(!target||!ts.isStringLiteralLike(target)) return issues.push([f,line,'computed']);
    const spec=target.text, alias=/^(?:@{1,2}|~{1,2})\//;
    let base;
    if(spec.startsWith('.')) base=path.join(path.dirname(f),spec);
    else if(scope==='autobyteus-web'&&alias.test(spec)) base=path.join(scope,spec.replace(alias,''));
    else {
      const p=[...pkg.keys()].find(p=>spec===p||spec.startsWith(p+'/'));
      if(p) cross.push([scope,pkg.get(p),f,line,k,spec]);
      else external.add(spec);
      return;
    }
    const clean=base.split(/[?#]/)[0], candidates=[clean,clean.replace(/\.([cm]?)js(x?)$/,'.$1ts$2')];
    for(const ext of ['ts','tsx','mts','cts','js','jsx','mjs','cjs','vue'])
      candidates.push(clean+'.'+ext,clean+'/index.'+ext);
    const dest=candidates.find(c=>source.has(c));
    if(!dest) return issues.push([f,line,spec]);
    if(source.get(dest)!==scope) return cross.push([scope,source.get(dest),f,line,k,dest]);
    records.push([scope,rel,line,dest.slice(scope.length+1),k]);
  }
  const types=b=>b?.elements?.length&&b.elements.every(s=>s.isTypeOnly);
  function visit(n) {
    if(ts.isImportDeclaration(n)){
      const c=n.importClause;
      add(n,n.moduleSpecifier,c?.isTypeOnly||(!c?.name&&types(c?.namedBindings))?'T':'V');
    } else if(ts.isExportDeclaration(n)&&n.moduleSpecifier)
      add(n,n.moduleSpecifier,n.isTypeOnly||types(n.exportClause)?'T':'V');
    else if(ts.isImportEqualsDeclaration(n)&&ts.isExternalModuleReference(n.moduleReference))
      add(n,n.moduleReference.expression,n.isTypeOnly?'T':'V');
    else if(ts.isImportTypeNode(n)) add(n,n.argument.literal,'T');
    else if(ts.isCallExpression(n)){
      if(n.expression.kind===ts.SyntaxKind.ImportKeyword) add(n,n.arguments[0],'D');
      if(ts.isIdentifier(n.expression)&&n.expression.text==='require') add(n,n.arguments[0],'V');
    }
    ts.forEachChild(n,visit);
  }
  visit(file);
}
for (const f of source.keys()) {
  const src=fs.readFileSync(f,'utf8');
  if(!f.endsWith('.vue')) { scan(f,src); continue; }
  const {descriptor:d,errors}=vue.parse(src,{filename:f});
  if(errors.length) throw Error(f+' '+errors[0]);
  for(const block of [d.script,d.scriptSetup].filter(Boolean)){
    if(block.src) throw Error('external script: '+f);
    scan(f,block.content,block.loc.start.line-1,/sx$/.test(block.lang)?ts.ScriptKind.TSX:ts.ScriptKind.TS);
  }
}
process.stdout.write(JSON.stringify({ts:ts.version,vue:vue.version,manifest,scopes:Object.fromEntries(scopes),records,issues,cross,external:[...external].sort()}));
