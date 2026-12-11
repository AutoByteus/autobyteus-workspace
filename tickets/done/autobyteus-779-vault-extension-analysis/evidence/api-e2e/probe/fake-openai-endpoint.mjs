// API-05 J5: a minimal OpenAI-compatible endpoint on loopback; answers /v1/models. Logs request paths only.
import http from 'node:http';
const port = Number(process.argv[2]);
http.createServer((req, res) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);
  if (req.url.endsWith('/models')) {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ object: 'list', data: [{ id: 'fake-779-model', object: 'model' }] }));
  } else { res.writeHead(404).end(); }
}).listen(port, '127.0.0.1', () => console.log(`listening ${port}`));
