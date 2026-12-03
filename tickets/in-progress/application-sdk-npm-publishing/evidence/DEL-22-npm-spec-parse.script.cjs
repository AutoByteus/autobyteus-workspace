const npa = require(process.argv[2] + '/node_modules/npm-package-arg');
for (const spec of process.argv.slice(3)) {
  try { const r = npa(spec); console.log(JSON.stringify(spec), '->', r.type, r.hosted ? `(hosted ${r.hosted.type}: ${r.hosted.user}/${r.hosted.project})` : '', r.saveSpec || ''); }
  catch (e) { console.log(JSON.stringify(spec), '-> error', e.code); }
}
