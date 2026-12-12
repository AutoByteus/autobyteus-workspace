const ts = require(process.argv[2]); const fs=require('fs'), path=require('path');
const root = process.argv[3]; const out = process.argv[4];
const files=[]; (function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name); if(e.isDirectory()) walk(p); else if(/\.(ts|mts|cts)$/.test(e.name)&&!e.name.endsWith('.d.ts')) files.push(p);}})(root);
const DEPTH=+process.env.DEPTH||1; const modOf = rel => { if(DEPTH===2){const s=rel.split('/'); return s.length===1?'(root)':s.slice(0,Math.min(2,s.length-1)).join('/');} const s=rel.split('/'); if(s.length===1) return '(root)'; if((s[0]==='services'||s[0]==='api') && s.length>2) return s[0]+'/'+s[1]; return s[0]; };
const edges={}; // "a -> b" : {value:count,type:count, samples:[]}
for(const f of files){
  const rel=path.relative(root,f); const src=ts.createSourceFile(f,fs.readFileSync(f,'utf8'),ts.ScriptTarget.Latest,true);
  const add=(spec,typeOnly)=>{ if(!spec.startsWith('.')) return; let t=path.normalize(path.join(path.dirname(rel),spec)); if(t.startsWith('..')) return; t=t.replace(/\.js$/,'.ts');
    const a=modOf(rel), b=modOf(t); if(a===b) return; const k=a+' -> '+b; const e=edges[k]||(edges[k]={value:0,type:0,samples:[]}); typeOnly?e.type++:e.value++; if(e.samples.length<3) e.samples.push(rel+' -> '+t+(typeOnly?' (type)':'')); };
  const visit=n=>{
    if(ts.isImportDeclaration(n)&&ts.isStringLiteral(n.moduleSpecifier)){ const c=n.importClause; let typeOnly=!!(c&&c.isTypeOnly); if(c&&!c.isTypeOnly&&!c.name&&c.namedBindings&&ts.isNamedImports(c.namedBindings)&&c.namedBindings.elements.length&&c.namedBindings.elements.every(e=>e.isTypeOnly)) typeOnly=true; add(n.moduleSpecifier.text,typeOnly); }
    else if(ts.isExportDeclaration(n)&&n.moduleSpecifier&&ts.isStringLiteral(n.moduleSpecifier)) add(n.moduleSpecifier.text,n.isTypeOnly);
    else if(ts.isCallExpression(n)&&n.expression.kind===ts.SyntaxKind.ImportKeyword&&n.arguments[0]&&ts.isStringLiteralLike(n.arguments[0])) add(n.arguments[0].text,false);
    else if(ts.isImportTypeNode(n)&&ts.isLiteralTypeNode(n.argument)&&ts.isStringLiteral(n.argument.literal)) add(n.argument.literal.text,true);
    ts.forEachChild(n,visit); };
  visit(src);
}
fs.writeFileSync(out,JSON.stringify(edges,null,1)); console.log(path.basename(out), 'files',files.length,'edges',Object.keys(edges).length);
