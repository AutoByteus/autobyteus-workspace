// API/E2E probe helpers (autobyteus-661 T-2): drive the BUILT autobyteus-network binary over stdin/stdout, as the
// extension's server part will, plus a stand-in node on a Unix caller socket and raw relay clients.
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import readline from "node:readline";

/** API/E2E guard (CRR-030 disclosure): the program reaches nothing but this computer: a closed proxy for everything else. */
export const GUARD = Object.freeze({ HTTPS_PROXY: "http://127.0.0.1:9", HTTP_PROXY: "http://127.0.0.1:9", https_proxy: "http://127.0.0.1:9", http_proxy: "http://127.0.0.1:9", NO_PROXY: "127.0.0.1,localhost", no_proxy: "127.0.0.1,localhost" });
export const BIN = process.env.ABN_BIN ?? "/tmp/661-api/t2/bin/autobyteus-network";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const until = async (what, check, ms = 60_000) => {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) { try { const v = await check(); if (v) return v; } catch (e) { last = e; } await sleep(250); }
  throw new Error(`Timed out: ${what}${last ? ` (${last})` : ""}`);
};
let failures = 0; const results = [];
export const check = (id, ok, detail) => { results.push({ id, ok: Boolean(ok), detail }); if (!ok) failures++; console.log(`${ok ? "PASS" : "FAIL"} ${id}${detail === undefined ? "" : ` :: ${typeof detail === "string" ? detail : JSON.stringify(detail)}`}`); };
export const summary = () => { console.log(`\nSUMMARY ${results.length - failures}/${results.length} pass`); return failures; };

export class Program {
  constructor(name, { stateDir, hostname, callerSocket, controlUrl, env = {}, extra = [] }) {
    Object.assign(this, { name, stateDir, hostname, callerSocket, controlUrl, env, extra });
    this.stdoutLines = []; this.stderr = ""; this.events = []; this.waiting = new Map(); this.next = 0; this.nonJson = [];
  }
  async start() {
    this.stdoutLines = []; this.events = []; this.stderr = ""; this.exit = null;
    const args = ["--state-dir", this.stateDir, "--hostname", this.hostname, "--caller-socket", this.callerSocket, "--control-url", this.controlUrl, ...this.extra];
    this.child = spawn(BIN, args, { env: { PATH: process.env.PATH, HOME: process.env.HOME, ...GUARD, ...this.env }, stdio: ["pipe", "pipe", "pipe"] });
    this.exited = new Promise((resolve) => this.child.once("exit", (code, signal) => { this.exit = { code, signal }; resolve(this.exit); }));
    this.child.stderr.on("data", (c) => { this.stderr += c.toString(); });
    readline.createInterface({ input: this.child.stdout }).on("line", (line) => {
      this.stdoutLines.push(line);
      let msg; try { msg = JSON.parse(line); } catch { this.nonJson.push(line); return; }
      if (msg.event) { this.events.push(msg); return; }
      const w = this.waiting.get(msg.id); if (w) { this.waiting.delete(msg.id); w(msg); }
    });
    await until(`${this.name} ready`, async () => this.events.length > 0 || this.exit, 30_000);
    return this.events[0];
  }
  raw(line) { this.child.stdin.write(line + "\n"); }
  call(action, input, ms = 60_000) {
    const id = String(++this.next);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.waiting.delete(id); reject(new Error(`${this.name}: no reply to ${action}`)); }, ms);
      this.waiting.set(id, (m) => { clearTimeout(timer); resolve(m); });
      this.raw(JSON.stringify(input === undefined ? { id, action } : { id, action, input }));
    });
  }
  async status() { return (await this.call("status")).result; }
  async waitState(state, ms = 60_000) { return until(`${this.name} ${state}`, async () => { const s = await this.status(); return s.state === state && s; }, ms); }
  async relay() { return (await this.call("relay")).result; }
  async closeStdin(ms = 25_000) { this.child.stdin.end(); return Promise.race([this.exited, sleep(ms).then(() => null)]); }
  async signal(sig, ms = 25_000) { this.child.kill(sig); return Promise.race([this.exited, sleep(ms).then(() => null)]); }
  kill() { try { this.child.kill("SIGKILL"); } catch {} }
  get output() { return this.stdoutLines.join("\n") + "\n" + this.stderr; }
}

/** A stand-in node on a caller socket: records each hand-over (preamble line + request head) and answers with them. */
export const startStandinNode = async (socketPath) => {
  try { fs.unlinkSync(socketPath); } catch {}
  fs.mkdirSync(path.dirname(socketPath), { recursive: true });
  const got = [];
  const server = net.createServer((conn) => {
    let buf = Buffer.alloc(0); let done = false;
    conn.on("data", (chunk) => {
      if (done) return; buf = Buffer.concat([buf, chunk]);
      const nl = buf.indexOf("\n"); const end = buf.indexOf("\r\n\r\n", nl + 1);
      if (nl < 0 || end < 0) return; done = true;
      const preamble = buf.subarray(0, nl + 1).toString(); const head = buf.subarray(nl + 1, end).toString();
      got.push({ preamble, head });
      const body = JSON.stringify({ preamble, head });
      conn.end(`HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: ${Buffer.byteLength(body)}\r\nConnection: close\r\n\r\n${body}`);
    });
    conn.on("error", () => {});
  });
  await new Promise((r) => server.listen(socketPath, r));
  return { got, close: () => new Promise((r) => server.close(() => r())) };
};

const basic = (user, pass) => `Basic ${Buffer.from(`${user}:${pass}`).toString("base64")}`;
/** Raw exchange with the relay: writes `head` (+ optional inner request after a 200 CONNECT), returns status line, headers, rest. */
export const relayRaw = (port, firstLines, { inner, ms = 15_000 } = {}) => new Promise((resolve) => {
  const sock = net.connect(port, "127.0.0.1"); let buf = ""; let sentInner = false;
  const finish = (why) => { clearTimeout(timer); sock.destroy(); const [headPart, ...rest] = buf.split("\r\n\r\n");
    const lines = headPart.split("\r\n"); resolve({ status: Number(lines[0]?.split(" ")[1] ?? 0), statusLine: lines[0], headers: lines.slice(1), rest: rest.join("\r\n\r\n"), raw: buf, why }); };
  const timer = setTimeout(() => finish("timeout"), ms);
  sock.on("connect", () => sock.write(firstLines));
  sock.on("data", (c) => { buf += c.toString();
    if (inner && !sentInner && buf.includes("\r\n\r\n") && / 200 /.test(buf.split("\r\n")[0])) { sentInner = true; sock.write(inner); } });
  sock.on("end", () => finish("end")); sock.on("error", (e) => finish(`error ${e.code}`));
});
export const connectReq = (target, auth) => `CONNECT ${target} HTTP/1.1\r\nHost: ${target}\r\n${auth ? `Proxy-Authorization: ${auth}\r\n` : ""}\r\n`;
export const absReq = (url, auth, extra = "") => `GET ${url} HTTP/1.1\r\nHost: ${new URL(url).host}\r\n${auth ? `Proxy-Authorization: ${auth}\r\n` : ""}Proxy-Connection: keep-alive\r\n${extra}Connection: close\r\n\r\n`;
export { basic };
