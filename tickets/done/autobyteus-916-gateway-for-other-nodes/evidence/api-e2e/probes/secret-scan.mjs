// Counts how often a secret (given on stdin, never printed) and other needles occur in files.
// Usage: node secret-scan.mjs <file-or-folder>... [-- <plain needle>...]   Runs on the Mac and in the VM.
import fs from 'node:fs';
import path from 'node:path';

const split = process.argv.indexOf('--');
const roots = process.argv.slice(2, split === -1 ? undefined : split);
const plain = split === -1 ? [] : process.argv.slice(split + 1);
const secret = fs.readFileSync(0, 'utf8').trim();
if (secret.length < 20) throw new Error('no secret on stdin');

const files = [];
const walk = (item) => {
  let stat;
  try { stat = fs.lstatSync(item); } catch { return; }
  if (stat.isDirectory()) for (const name of fs.readdirSync(item)) walk(path.join(item, name));
  else if (stat.isFile() && stat.size < 512 * 1024 * 1024) files.push(item);
};
roots.forEach(walk);

const count = (buffer, needle) => {
  let total = 0;
  for (let at = buffer.indexOf(needle); at !== -1; at = buffer.indexOf(needle, at + 1)) total += 1;
  return total;
};
const totals = new Map([['<gateway token>', 0], ...plain.map((needle) => [needle, 0])]);
const holders = [];
for (const file of files) {
  let buffer;
  try { buffer = fs.readFileSync(file); } catch { continue; }
  const found = count(buffer, secret);
  totals.set('<gateway token>', totals.get('<gateway token>') + found);
  if (found) holders.push(file);
  for (const needle of plain) totals.set(needle, totals.get(needle) + count(buffer, needle));
}
console.log(`scanned ${files.length} files, ${files.reduce((sum, file) => sum + fs.statSync(file).size, 0)} bytes under ${roots.join(' ')}`);
for (const [needle, total] of totals) console.log(`  ${needle}: ${total}`);
for (const file of holders) console.log(`  holds the token: ${file}`);
