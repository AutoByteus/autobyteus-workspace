// Probe-only stand-in npm registry: GET packument (404 until published) and PUT publish. Records every request.
// usage: node probe-registry.mjs <port> <log file>
import http from 'node:http';
import fs from 'node:fs';
const [port, logFile] = [Number(process.argv[2]), process.argv[3]];
const store = new Map();
http.createServer((req, res) => {
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const body = Buffer.concat(chunks);
    const name = decodeURIComponent(req.url.split('?')[0].slice(1));
    const entry = { method: req.method, url: req.url, name, authorization: req.headers.authorization ? req.headers.authorization.replace(/(Bearer ).+/, '$1<token>') : null, bytes: body.length };
    if (req.method === 'PUT') {
      try { const doc = JSON.parse(body.toString()); entry.access = doc.access; entry.tags = doc['dist-tags']; entry.versions = Object.keys(doc.versions ?? {}); entry.attachments = Object.keys(doc._attachments ?? {}); store.set(name, doc); } catch (e) { entry.parseError = String(e); }
      fs.appendFileSync(logFile, JSON.stringify(entry) + '\n');
      res.writeHead(201, { 'content-type': 'application/json' }); res.end('{"ok":true}'); return;
    }
    fs.appendFileSync(logFile, JSON.stringify(entry) + '\n');
    if (store.has(name)) { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(store.get(name))); return; }
    res.writeHead(404, { 'content-type': 'application/json' }); res.end('{"error":"not found"}');
  });
}).listen(port, '127.0.0.1', () => console.log(`probe registry on ${port}`));
