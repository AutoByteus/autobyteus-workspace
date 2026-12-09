// The node side of the prototype: page assets with the sandbox CSP, the page's computer list, and the screen relay
// (WebSocket <-> the computer's published VNC port), all under one page path. Logs what the relay sees.
import http from "node:http";
import net from "node:net";
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire("/Users/normy/autobyteus_org/autobyteus-workspace-superrepo/node_modules/.pnpm/ws@8.22.0/node_modules/ws/package.json");
const { WebSocketServer } = require("ws");

const [, , listenPort, vncPort] = process.argv;
const PAGE = "/application-pages/app1/TOKEN";
const CSP = "sandbox allow-scripts allow-forms allow-modals";
const log = (line) => process.stdout.write(`${line}\n`);

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/host.html") {
    res.writeHead(200, { "content-type": "text/html" });
    return res.end(fs.readFileSync(new URL("./host.html", import.meta.url)));
  }
  if (url.pathname === `/rest${PAGE}/assets/index.html`) {
    res.writeHead(200, { "content-type": "text/html", "content-security-policy": CSP });
    return res.end('<!doctype html><div id="screen" style="width:640px;height:400px"></div><script src="./app.js"></script>');
  }
  if (url.pathname === `/rest${PAGE}/assets/app.js`) {
    res.writeHead(200, { "content-type": "text/javascript", "content-security-policy": CSP });
    return res.end(fs.readFileSync(new URL("./dist/app.js", import.meta.url)));
  }
  if (url.pathname === `/rest${PAGE}/computers`) {
    log(`list origin=${req.headers.origin}`);
    res.writeHead(200, { "content-type": "application/json", "access-control-allow-origin": "null" });
    return res.end(JSON.stringify({ computers: [{ computerId: "cmp_proto", state: "ready", kind: "plain", agentRunId: "run-1", bindingId: "b-1" }] }));
  }
  res.writeHead(404); res.end();
});

const wss = new WebSocketServer({ noServer: true });
server.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url, "http://x");
  log(`upgrade path=${url.pathname} mode=${url.searchParams.get("mode")} origin=${req.headers.origin}`);
  if (url.pathname !== `/ws${PAGE}/computers/cmp_proto/screen`) return socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => {
    const tcp = net.connect({ host: "127.0.0.1", port: Number(vncPort) });
    let toViewer = 0; const fromViewerTypes = new Map();
    tcp.on("data", (chunk) => { toViewer += chunk.length; ws.send(chunk); });
    ws.on("message", (data) => {
      const type = data[0];
      fromViewerTypes.set(type, (fromViewerTypes.get(type) ?? 0) + 1);
      tcp.write(data);
    });
    const end = () => { log(`stream ended bytesToViewer=${toViewer} viewerMessageFirstBytes=${JSON.stringify([...fromViewerTypes])}`); tcp.destroy(); ws.close(); };
    ws.on("close", end); tcp.on("close", () => ws.close());
  });
});
server.listen(Number(listenPort), "127.0.0.1", () => log(`listening ${listenPort}`));
