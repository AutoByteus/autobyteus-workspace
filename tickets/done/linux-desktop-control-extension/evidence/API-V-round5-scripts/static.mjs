import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'
http.createServer((q, r) => {
  const f = path.join('/journey/catalog', path.basename(new URL(q.url, 'http://x').pathname))
  if (!fs.existsSync(f)) { r.statusCode = 404; r.end(); return }
  r.end(fs.readFileSync(f))
}).listen(8781, '127.0.0.1')
