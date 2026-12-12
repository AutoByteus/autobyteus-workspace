// Run from the repository root with the interrupted log on stdin. The probe's own ID rules, minus completed IDs.
import { readFileSync as read } from 'node:fs';
import { CASE_ID_PATTERN, caseModulesOf } from '../../../../../../autobyteus-web/tests/e2e/mobile-shell-case-ids.mjs';
const folder = 'autobyteus-web/tests/e2e/';
const probe = read(folder+'mobile-shell-probe.mjs','utf8');
const ids = ['MSP-63','MSP-64',...[probe,...caseModulesOf(probe).map(name=>read(folder+name,'utf8'))].flatMap(src=>[...src.matchAll(CASE_ID_PATTERN)].map(m=>m[1]))];
const done = new Set([...read(0,'utf8').matchAll(/\[mobile-shell\] (MSP-[\d-]+) Pass/g)].map(m=>m[1]));
console.error({total:ids.length,passed:done.size});
console.log(ids.filter(id=>!done.has(id)).join(','));
