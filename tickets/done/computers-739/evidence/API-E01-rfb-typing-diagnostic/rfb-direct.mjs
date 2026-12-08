// Temporary diagnostic (API-E01): type into a computer-like container's Chromium over raw RFB on its VNC port,
// with and without Shift for symbols and with per-key delays; read /json/list inside after each attempt.
import net from "node:net";
import { execFileSync } from "node:child_process";
const [port, container] = [Number(process.argv[2]), process.argv[3]];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sock = net.connect(port, "127.0.0.1");
let buf = Buffer.alloc(0); let wake = null;
sock.on("data", (d) => { buf = Buffer.concat([buf, d]); wake?.(); });
const need = async (n) => { while (buf.length < n) await new Promise((r) => { wake = r; }); const o = buf.subarray(0, n); buf = buf.subarray(n); return o; };
await new Promise((r) => sock.once("connect", r));
console.log("version", (await need(12)).toString().trim()); sock.write("RFB 003.008\n");
const n = (await need(1))[0]; const types = [...await need(n)]; console.log("security", types); sock.write(Buffer.from([1]));
console.log("result", (await need(4)).readUInt32BE(0)); sock.write(Buffer.from([1]));
const init = await need(24); const w = init.readUInt16BE(0), h = init.readUInt16BE(2); await need(init.readUInt32BE(20)); console.log("size", w, h);
sock.on("data", () => { buf = Buffer.alloc(0); });
const key = (k, d) => { const b = Buffer.alloc(8); b[0] = 4; b[1] = d ? 1 : 0; b.writeUInt32BE(k, 4); sock.write(b); };
const click = () => { for (const m of [1, 0]) { const b = Buffer.alloc(6); b[0] = 5; b[1] = m; b.writeUInt16BE(w >> 2, 2); b.writeUInt16BE(h >> 1, 4); sock.write(b); } };
const SHIFTED = new Set([...'~!@#$%^&*()_+{}|:"<>?ABCDEFGHIJKLMNOPQRSTUVWXYZ']);
const typeText = async (text, { shift, delay }) => { for (const ch of text) { const s = shift && SHIFTED.has(ch); if (s) key(0xffe1, true); key(ch.codePointAt(0), true); key(ch.codePointAt(0), false); if (s) key(0xffe1, false); if (delay) await sleep(delay); } };
const urls = () => { try { return JSON.parse(execFileSync("docker", ["exec", container, "curl", "-s", "http://127.0.0.1:9222/json/list"]).toString()).map((t) => t.url); } catch { return []; } };
for (const [label, opts] of [["noshift-nodelay", { shift: false, delay: 0 }], ["shift-delay30", { shift: true, delay: 30 }]]) {
  click(); await sleep(300);
  key(0xffe3, true); await sleep(30); key(0x6c, true); key(0x6c, false); await sleep(30); key(0xffe3, false); await sleep(500);
  await typeText(`about:blank#${label}`, opts); await sleep(200);
  key(0xff0d, true); key(0xff0d, false); await sleep(2500);
  console.log(label, JSON.stringify(urls()));
}
sock.end();
