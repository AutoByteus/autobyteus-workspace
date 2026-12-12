import { spawn } from 'node:child_process';
const [tsserver, file] = process.argv.slice(2);
const p = spawn(process.execPath, [tsserver], { stdio: ['pipe', 'pipe', 'inherit'] });
let buf = '';
p.stdout.on('data', (d) => {
  buf += d;
  for (const line of buf.split('\n')) {
    if (!line.startsWith('{')) continue;
    const m = JSON.parse(line);
    if (m.event === 'semanticDiag') { console.log(JSON.stringify(m.body.diagnostics.map((x) => `${x.start.line}: TS${x.code} ${x.text}`), null, 1)); }
    if (m.event === 'requestCompleted') { p.kill(); }
    if (m.type === 'response' && m.command === 'projectInfo') console.log('project:', m.body.configFileName);
  }
  buf = buf.slice(buf.lastIndexOf('\n') + 1);
});
const send = (o) => p.stdin.write(JSON.stringify(o) + '\n');
send({ seq: 1, type: 'request', command: 'open', arguments: { file } });
send({ seq: 2, type: 'request', command: 'projectInfo', arguments: { file, needFileNameList: false } });
send({ seq: 3, type: 'request', command: 'geterr', arguments: { files: [file], delay: 0 } });
