// A storage computer that is there and says nothing (asleep or hung): connections are accepted and never answered.
import net from 'node:net'
net.createServer((socket) => { socket.on('error', () => {}) }).listen(18800, '192.168.64.1', () => console.log('silent on 192.168.64.1:18800'))
