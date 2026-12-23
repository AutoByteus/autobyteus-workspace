// serve.cjs <folder> <port> <reports file>: serves the folder on 127.0.0.1 and appends POSTed reports to the file.
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const [root, port, reports] = process.argv.slice(2);
http.createServer(async (req, res) => {
  if (req.method === "POST") { let body = ""; for await (const c of req) body += c; fs.appendFileSync(reports, body + "\n"); res.end("ok"); return; }
  const file = path.join(root, path.basename(new URL(req.url, "http://x").pathname));
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { res.statusCode = 404; res.end(); return; }
  res.setHeader("content-type", "text/html; charset=utf-8"); res.setHeader("cache-control", "no-store"); res.end(fs.readFileSync(file));
}).listen(Number(port), "127.0.0.1");
