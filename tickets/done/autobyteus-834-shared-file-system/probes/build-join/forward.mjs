// On this Mac, on the VMs' bridge address only: each VM reaches the other node through here (the VMs are isolated).
import net from 'node:net'
for (const [port, target] of [[18800, '192.168.64.10'], [18801, '192.168.64.13']]) {
  net.createServer((client) => {
    const far = net.connect(8000, target)
    const end = () => { client.destroy(); far.destroy() }
    for (const socket of [client, far]) socket.on('error', end).on('close', end)
    client.pipe(far).pipe(client)
  }).listen(port, '192.168.64.1', () => console.log(`192.168.64.1:${port} -> ${target}:8000`))
}
