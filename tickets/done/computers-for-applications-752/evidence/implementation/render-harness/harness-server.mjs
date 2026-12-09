// Implementation self-check harness (autobyteus-752, IR-001): serves the packed Computer Desk page as a standalone-shaped
// host so it can be rendered and used in a browser. The page list, the backend calls and the desktop stream are fakes,
// except the stream's far end: the RFB server of one named chrome-vnc container. Not the product's routes; the real
// routes are covered by the server unit tests and by API/E2E.
import http from "node:http";
import net from "node:net";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const [, , listenPort, vncPort, uiRoot] = process.argv;
const require = createRequire(path.resolve(uiRoot, "../../../../../../../autobyteus-server-ts/package.json"));
const { WebSocketServer } = require("ws");
const log = (line) => process.stdout.write(`${new Date().toISOString()} ${line}\n`);

const state = {
  mode: "studio", // "studio": 200 list; "standalone": 409 COMPUTERS_NEED_STUDIO
  computers: [
    { computerId: "cmp_render01", state: "ready", kind: "plain", agentRunId: "run-1", bindingId: "binding-1" },
    { computerId: "cmp_render02", state: "starting", kind: "autobyteus", agentRunId: "run-1", bindingId: "binding-1" },
  ],
  events: [
    { eventId: "e1", type: "ready", computerId: "cmp_render01", kind: "plain", reason: null, agentRunId: "run-1", publishedAt: new Date().toISOString() },
  ],
  sockets: new Map(),
};

const json = (res, status, body) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const body = await new Promise((resolve) => { let data = ""; req.on("data", (c) => { data += c; }); req.on("end", () => resolve(data ? JSON.parse(data) : null)); });
  if (url.pathname === "/_autobyteus/bootstrap") {
    return json(res, 200, { contractVersion: "1",
      application: { applicationId: "computer-desk", localApplicationId: "computer-desk", packageId: "render-harness", name: "Computer Desk" },
      transportPaths: { backendBasePath: "/_autobyteus/backend", backendNotificationsPath: null, backendWebSocketBasePath: null,
        agentCommunicationWebSocketBasePath: "/_autobyteus/agent-communication" } });
  }
  if (url.pathname === "/_autobyteus/computers") {
    log(`list mode=${state.mode}`);
    return state.mode === "studio" ? json(res, 200, { computers: state.computers })
      : json(res, 409, { code: "COMPUTERS_NEED_STUDIO", message: "Computers need AutoByteus Studio." });
  }
  if (url.pathname === "/_autobyteus/backend/queries/computerEvents") return json(res, 200, { result: state.events });
  if (url.pathname === "/_autobyteus/backend/commands/ask") { log(`ask text=${JSON.stringify(body?.input?.text)}`); return json(res, 200, { result: { bindingId: "binding-1" } }); }
  if (url.pathname === "/_autobyteus/backend/commands/removeComputer") {
    const id = body?.input?.computerId; log(`removeComputer ${id}`);
    removeComputer(id, "removed_by_application");
    return json(res, 200, { result: { removed: true } });
  }
  if (url.pathname === "/__control") {
    if (url.searchParams.get("mode")) state.mode = url.searchParams.get("mode");
    if (url.searchParams.get("ready")) state.computers = state.computers.map((c) => c.computerId === url.searchParams.get("ready") ? { ...c, state: "ready" } : c);
    if (url.searchParams.get("remove")) removeComputer(url.searchParams.get("remove"), "idle");
    return json(res, 200, { mode: state.mode, computers: state.computers, streams: [...state.sockets.keys()] });
  }
  const file = path.join(uiRoot, url.pathname === "/" ? "index.html" : url.pathname);
  if (file.startsWith(uiRoot) && fs.existsSync(file) && fs.statSync(file).isFile()) {
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
    return res.end(fs.readFileSync(file));
  }
  res.writeHead(404); res.end();
});

const removeComputer = (id, reason) => {
  const gone = state.computers.find((c) => c.computerId === id);
  state.computers = state.computers.filter((c) => c.computerId !== id);
  if (gone?.state === "ready") state.events = [{ eventId: `e${Date.now()}`, type: "removed", computerId: id, kind: gone.kind, reason, agentRunId: "run-1", publishedAt: new Date().toISOString() }, ...state.events];
  for (const ws of state.sockets.get(id) ?? []) ws.close(4502, "COMPUTER_DESKTOP_DISCONNECTED");
};

const wss = new WebSocketServer({ noServer: true });
server.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url, "http://x");
  const match = url.pathname.match(/^\/_autobyteus\/computers\/([^/]+)\/desktop$/);
  const computer = match && state.computers.find((c) => c.computerId === decodeURIComponent(match[1]));
  log(`upgrade ${url.pathname} mode=${url.searchParams.get("mode")} found=${Boolean(computer)}`);
  wss.handleUpgrade(req, socket, head, (ws) => {
    if (!computer || computer.state !== "ready") return ws.close(4404, "COMPUTER_DESKTOP_UNAVAILABLE");
    const open = [...state.sockets.values()].reduce((n, set) => n + set.size, 0);
    if (open >= 4) return ws.close(4429, "COMPUTER_DESKTOP_TOO_MANY_VIEWERS");
    const set = state.sockets.get(computer.computerId) ?? new Set();
    set.add(ws); state.sockets.set(computer.computerId, set);
    const tcp = net.connect({ host: "127.0.0.1", port: Number(vncPort) });
    let toViewer = 0; let fromViewer = 0;
    tcp.on("data", (chunk) => { toViewer += chunk.length; ws.send(chunk); });
    ws.on("message", (data) => { fromViewer += 1; tcp.write(data); });
    const end = () => { set.delete(ws); tcp.destroy(); log(`stream ended ${computer.computerId} mode=${url.searchParams.get("mode")} bytesToViewer=${toViewer} viewerMessages=${fromViewer}`); };
    ws.on("close", end);
    tcp.on("close", () => ws.close(4502, "COMPUTER_DESKTOP_DISCONNECTED"));
  });
});
server.listen(Number(listenPort), "127.0.0.1", () => log(`listening ${listenPort}`));
