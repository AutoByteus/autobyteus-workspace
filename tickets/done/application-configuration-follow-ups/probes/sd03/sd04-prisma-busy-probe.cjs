// SD-04: does Prisma (5.22, SQLite) wait on a database another process holds locked?
const { spawn } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');
const { PrismaClient } = require(process.argv[2]);
const run = async (holdMs) => {
  const file = `/tmp/busyprobe/sd04-${holdMs}.db`;
  try { require('fs').unlinkSync(file); } catch {}
  const d = new DatabaseSync(file); d.exec('CREATE TABLE t(a)'); d.close();
  const holder = spawn(process.execPath, ['-e', `const{DatabaseSync}=require('node:sqlite');const d=new DatabaseSync('${file}');d.exec('BEGIN IMMEDIATE');d.exec('INSERT INTO t VALUES(0)');process.stdout.write('L');setTimeout(()=>{d.exec('COMMIT');d.close()},${holdMs})`], { stdio: ['ignore', 'pipe', 'ignore'] });
  await new Promise((r) => holder.stdout.once('data', r));
  const prisma = new PrismaClient({ datasourceUrl: `file:${file}` });
  const t0 = Date.now();
  let result;
  try { await prisma.$executeRawUnsafe('INSERT INTO t VALUES(1)'); result = 'ok'; }
  catch (e) { result = 'error: ' + String(e.message).split('\n').filter(Boolean).slice(-1)[0]; }
  console.log(JSON.stringify({ lockHeldMs: holdMs, prismaWaitedMs: Date.now() - t0, result }));
  await prisma.$disconnect(); holder.kill();
};
(async () => { for (const ms of [2000, 8000]) await run(ms); })();
