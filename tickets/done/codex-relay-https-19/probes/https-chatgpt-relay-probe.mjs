// Feasibility probe for autobyteus-19 (not product code).
// A local HTTPS relay with a probe-only certificate. It forwards Codex's ChatGPT-backend calls to
// https://chatgpt.com, dropping the caller's placeholder credentials and attaching the access token and
// account ID read (read-only, per call) from the owner's Codex login file. It never renews the login and
// never logs a credential value.
//
// usage: node https-chatgpt-relay-probe.mjs <port> <certDir> <logFile> [--ws=refuse404|close] [--base=/relay/openai] [--plain]
//   --plain: plain HTTP (control for the HTTPS requirement)
//   --require-pass: refuse a call without Authorization with 401 RUN_PASS_INVALID, as the AutoByteus local route
//   --refuse-responses: answer the model call with an AutoByteus relay refusal (403, Anthropic envelope)
//   certDir holds leaf.pem and leaf-key.pem; the client trusts ca.pem (CODEX_CA_CERTIFICATE).
import https from "node:https";
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [port, certDir, logFile] = process.argv.slice(2);
const flag = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? fallback;
const wsMode = flag("ws", "refuse404");
const base = flag("base", "/relay/openai");
const log = (entry) => fs.appendFileSync(logFile, `${JSON.stringify({ at: new Date().toISOString(), ...entry })}\n`);

const readLogin = () => {
  const home = process.env.PROBE_CODEX_HOME || path.join(os.homedir(), ".codex");
  const auth = JSON.parse(fs.readFileSync(path.join(home, "auth.json"), "utf8"));
  return { token: auth.tokens.access_token, accountId: auth.tokens.account_id };
};

const DROP = new Set(["authorization", "chatgpt-account-id", "host", "connection", "upgrade", "keep-alive",
  "proxy-connection", "transfer-encoding", "sec-websocket-key", "sec-websocket-version", "sec-websocket-extensions",
  "sec-websocket-protocol"]);

const plain = process.argv.includes("--plain");
const handler = (req, res) => {
  const started = Date.now();
  if (!req.url.startsWith(`${base}/backend-api/`)) {
    log({ method: req.method, path: req.url, status: 404, note: "outside relay base" });
    res.writeHead(404).end();
    return;
  }
  const upstreamPath = req.url.slice(base.length);
  if (process.argv.includes("--require-pass") && !req.headers.authorization) {
    // As the AutoByteus local route: a call without the pass in a credential header is refused (RUN_PASS_INVALID).
    log({ method: req.method, path: upstreamPath, status: 401, note: "no pass" });
    res.writeHead(401, { "content-type": "application/json" }).end(JSON.stringify({ type: "error",
      error: { type: "authentication_error", code: "RUN_PASS_INVALID", message: "The run pass is not valid." } }));
    return;
  }
  if (process.argv.includes("--refuse-responses") && upstreamPath.startsWith("/backend-api/codex/responses")) {
    // A relay refusal as AutoByteus sends it (Anthropic Messages envelope), to see what Codex shows.
    log({ method: req.method, path: upstreamPath, status: 403, note: "refused by probe" });
    res.writeHead(403, { "content-type": "application/json", "x-autobyteus-relay-reply": "refused" }).end(JSON.stringify({
      type: "error", error: { type: "permission_error", code: "RELAY_LOGIN_TOKENS_OFF",
        message: "The relay node's login-token setting is off, so it does not attach login tokens." } }));
    return;
  }
  const callerHadAuth = Boolean(req.headers.authorization);
  const login = readLogin();
  const headers = {};
  for (const [k, v] of Object.entries(req.headers)) if (!DROP.has(k)) headers[k] = v;
  headers.authorization = `Bearer ${login.token}`;
  headers["chatgpt-account-id"] = login.accountId;
  const isAccountCheck = upstreamPath.startsWith("/backend-api/wham/accounts/check");
  if (isAccountCheck) delete headers["accept-encoding"];
  const up = https.request({ host: "chatgpt.com", port: 443, method: req.method, path: upstreamPath, headers }, (upRes) => {
    const entry = { method: req.method, path: upstreamPath.split("?")[0], status: upRes.statusCode, callerHadAuth,
      contentType: upRes.headers["content-type"] };
    if (isAccountCheck) {
      const chunks = [];
      upRes.on("data", (c) => chunks.push(c));
      upRes.on("end", () => {
        const body = Buffer.concat(chunks);
        try {
          const parsed = JSON.parse(body.toString("utf8"));
          entry.accounts = (parsed.accounts ?? []).map((a) => ({
            isLoginAccount: a.id === login.accountId,
            workspace_backend_origin: a.workspace_backend_origin,
            account_routing_override: a.account_routing_override,
          }));
        } catch { entry.note = "account check body not JSON"; }
        entry.ms = Date.now() - started;
        log(entry);
        const h = { ...upRes.headers }; delete h["content-length"]; delete h["transfer-encoding"];
        res.writeHead(upRes.statusCode, h).end(body);
      });
      return;
    }
    res.writeHead(upRes.statusCode, upRes.headers);
    let bytes = 0;
    upRes.on("data", (c) => { bytes += c.length; res.write(c); });
    upRes.on("end", () => { entry.bytes = bytes; entry.ms = Date.now() - started; log(entry); res.end(); });
  });
  up.on("error", (e) => { log({ method: req.method, path: upstreamPath, error: e.code ?? e.message }); res.writeHead(502).end(); });
  req.pipe(up);
};
const server = plain ? http.createServer(handler) : https.createServer({
  cert: fs.readFileSync(path.join(certDir, "leaf.pem")),
  key: fs.readFileSync(path.join(certDir, "leaf-key.pem")),
}, handler);

server.on("upgrade", (req, socket) => {
  log({ method: req.method, path: req.url, upgrade: req.headers.upgrade, ws: wsMode });
  if (wsMode === "close") socket.destroy();
  else socket.end("HTTP/1.1 404 Not Found\r\ncontent-length: 0\r\nconnection: close\r\n\r\n");
});

server.listen(Number(port), "127.0.0.1", () => log({ note: `listening ${plain ? "http" : "https"}://127.0.0.1:${port}${base}`, wsMode }));
