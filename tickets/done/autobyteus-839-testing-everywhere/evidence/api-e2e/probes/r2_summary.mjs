// Per file: statuses and the time window of its tests. Per AutoByteus node process: first and last time seen.
import { readFileSync } from 'node:fs';
const [json, samples] = process.argv.slice(2);
const report = JSON.parse(readFileSync(json, 'utf8'));
const hms = (ms) => new Date(ms).toISOString().slice(11, 19);
let skipped = 0; let failed = 0;
const windows = [];
for (const file of report.testResults) {
  const counts = {};
  for (const a of file.assertionResults) counts[a.status] = (counts[a.status] ?? 0) + 1;
  skipped += file.assertionResults.filter((a) => !['passed', 'failed'].includes(a.status)).length;
  failed += counts.failed ?? 0;
  const name = file.name.replace(/.*\/tests\//, 'tests/');
  windows.push([file.startTime, file.endTime]);
  console.log(`FILE ${name}: ${JSON.stringify(counts)}; tests ran ${hms(file.startTime)}–${hms(file.endTime)} UTC; suite status ${file.status}`);
}
windows.sort((a, b) => a[0] - b[0]);
const overlap = windows.some((w, i) => i > 0 && w[0] < windows[i - 1][1]);
console.log(`SKIPPED cases: ${skipped}; failed: ${failed}; total ${report.numTotalTests}; test windows of different files overlap: ${overlap}`);
const byTime = new Map(); const seen = new Map();
for (const line of readFileSync(samples, 'utf8').split('\n').filter(Boolean)) {
  const [i, t, pid] = line.split(' ');
  if (!byTime.has(i)) byTime.set(i, new Set());
  if (pid === '-') continue;
  byTime.get(i).add(pid);
  const w = seen.get(pid) ?? [Number(t), Number(t)];
  w[1] = Number(t); seen.set(pid, w);
}
for (const [pid, [a, b]] of seen) console.log(`NODE process ${pid}: seen ${hms(a * 1000)}–${hms(b * 1000)} UTC`);
const max = Math.max(0, ...[...byTime.values()].map((s) => s.size));
console.log(`MAX AutoByteus node processes at once: ${max} (${seen.size} seen, ${byTime.size} samples)`);
