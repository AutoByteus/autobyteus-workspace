import net from 'node:net'; import fs from 'node:fs'; import { openDoor } from './door.mjs'
const d = await openDoor({ token: fs.readFileSync('./tok', 'utf8').trim(), log: (l) => console.log(l), link: () => new Promise((ok, no) => { const s = net.connect('./n.sock', () => ok(s)); s.on('error', no) }) })
console.log('port ' + d.port)
