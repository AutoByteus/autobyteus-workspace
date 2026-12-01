// One "peer" for the E-4 trace: a Fastify server (the server package's own Fastify, its defaults) on the given port, with
// one POST route that answers its pid. SIGTERM closes it as the server does (app.close), then exits. When listening it
// writes the ready file. autobyteus-685 E-4 (FU-A4).
const fs = require('node:fs');
const [, , serverDir, port, readyFile] = process.argv;
const Fastify = require(require.resolve('fastify', { paths: [serverDir] }));
const app = Fastify();
app.post('/rest/remote/messages', async () => ({ accepted: true, pid: process.pid }));
process.on('SIGTERM', () => { app.close().then(() => process.exit(0)); });
app.listen({ host: '127.0.0.1', port: Number(port) }).then(() => fs.writeFileSync(readyFile, String(process.pid)));
