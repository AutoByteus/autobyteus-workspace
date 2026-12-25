import net from 'node:net'
const [host, port, target] = process.argv.slice(2)
net.createServer((c) => { const s = net.connect(20500, target); c.pipe(s).pipe(c); const e = () => { c.destroy(); s.destroy() }; for (const x of [c, s]) { x.on('error', e); x.on('close', e) } }).listen(+port, host, () => console.log('up'))
