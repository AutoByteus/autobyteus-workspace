// Compare the module graph of two autobyteus-server-ts/src trees (uses IMP-04-module-graph.cjs for each tree).
// Usage: node IMP-18-module-graph-compare.cjs <base src dir> <branch src dir> <depth1|depth2>
const { execFileSync } = require('child_process');
const path = require('path');
const [, , baseSrc, branchSrc, granularity = 'depth1'] = process.argv;
const run = (src) => JSON.parse(execFileSync('node', [path.join(__dirname, 'IMP-04-module-graph.cjs'), src, granularity], { maxBuffer: 1 << 28 }).toString());
const base = run(baseSrc), branch = run(branchSrc);
const pairs = (g) => { const s = new Set(); for (const k of Object.keys(g.edges)) { const [a, b] = k.split(' -> '); if (g.edges[`${b} -> ${a}`]) s.add([a, b].sort().join(' <-> ')); } return s; };
const bp = pairs(base), np = pairs(branch);
const newPairs = [...np].filter((p) => !bp.has(p)), gonePairs = [...bp].filter((p) => !np.has(p));
const newEdges = Object.keys(branch.edges).filter((k) => !base.edges[k]);
console.log(`${granularity}: files base ${base.files} branch ${branch.files}; module edges base ${Object.keys(base.edges).length} branch ${Object.keys(branch.edges).length}; two-way pairs base ${bp.size} branch ${np.size}`);
console.log('NEW two-way pairs:', JSON.stringify(newPairs));
console.log('removed two-way pairs:', JSON.stringify(gonePairs));
console.log(`new module edges (${newEdges.length}):`);
for (const k of newEdges) console.log(`   ${k}    e.g. ${branch.edges[k][0]}`);
