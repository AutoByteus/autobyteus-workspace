// autobyteus-944 lab: one per computer, inside its namespace. The repository's own stand-in for a private network
// (signed catalog with the stand-in extension, and the fake relay), for computers that are apart.
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import { startCatalog } from "/home/labuser/w/repo/autobyteus-server-ts/tests/e2e/helpers/private-network-test-network.ts";
import { startFakeNetworkRelay } from "/home/labuser/w/repo/autobyteus-server-ts/tests/helpers/fake-network-relay.ts";

const self = process.argv[2] as "a" | "b" | "c";
const HOME = `/home/lab/${self}`;
const IP = { a: "100.64.0.1", b: "100.64.0.2", c: "100.64.0.3" } as const;
const OWNER = "owner@example.com";
const socketOf = (name: string) => name === "c" ? `/home/lab/c/data/private-network/caller.sock` : `/home/lab/${name}/.autobyteus/server-data/private-network/caller.sock`;
const controlFile = `${HOME}/lab-control.json`;
if (!fs.existsSync(controlFile)) fs.writeFileSync(controlFile, JSON.stringify({ joined: true, accounts: {} }));
const control = () => JSON.parse(fs.readFileSync(controlFile, "utf8")) as { joined: boolean; accounts: Record<string, string> };

const catalog = await startCatalog();
const relay = await startFakeNetworkRelay({ credential: `relay-${self}`, route: (authority) => {
  const to = (Object.keys(IP) as (keyof typeof IP)[]).find((name) => name !== self && authority === `${IP[name]}:8000`);
  return to && control().joined ? { callerSocket: socketOf(to), caller: { machine: `machine-${self}`, account: OWNER, ip: IP[self] } } : null;
} });

// The real network program's relay (autobyteus-network internal/relay/relay.go) tunnels CONNECT and also forwards plain
// absolute-form HTTP, which is how the desktop's proxy sends http:// requests. The repository's fake relay only tunnels,
// so this front adds the forwarding: each plain request goes through one tunnel of the fake relay.
const BASIC = `Basic ${Buffer.from(`autobyteus:${relay.credential}`).toString("base64")}`;
const tunnel = (authority: string, authorization: string | undefined) => new Promise<net.Socket>((resolve, reject) => {
  const asked = http.request({ host: "127.0.0.1", port: relay.port, method: "CONNECT", path: authority, headers: authorization ? { "proxy-authorization": authorization } : {} });
  asked.on("connect", (response, socket) => { if (response.statusCode === 200) resolve(socket); else { socket.destroy(); reject(new Error(`relay ${response.statusCode}`)); } });
  asked.on("error", reject);
  asked.end();
});
const front = http.createServer((request, response) => {
  if (request.headers["proxy-authorization"] !== BASIC) { response.writeHead(407, { "proxy-authenticate": 'Basic realm="autobyteus"' }); response.end(); return; }
  const url = new URL(request.url ?? "");
  void tunnel(`${url.hostname}:${url.port || 80}`, BASIC).then((socket) => {
    const headers: Record<string, unknown> = { ...request.headers };
    delete headers["proxy-authorization"]; delete headers["proxy-connection"];
    const agent = new http.Agent({ keepAlive: false });
    (agent as unknown as { createConnection: () => net.Socket }).createConnection = () => socket;
    const forward = http.request({ agent, method: request.method, path: `${url.pathname}${url.search}`, headers: headers as http.OutgoingHttpHeaders }, (answer) => {
      fs.appendFileSync(`${HOME}/relay.log`, `${new Date().toISOString()} FORWARD ${request.method} ${url.host}${url.pathname} ${answer.statusCode}\n`);
      response.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(response);
      answer.on("end", () => socket.destroy());
    });
    forward.on("error", () => { response.destroy(); socket.destroy(); });
    request.pipe(forward);
  }, () => { response.writeHead(502); response.end(); });
});
front.on("connect", (request, client, head) => {
  const upstream = net.connect(relay.port, "127.0.0.1", () => {
    const authorization = request.headers["proxy-authorization"];
    upstream.write(`CONNECT ${request.url} HTTP/1.1\r\nHost: ${request.url}\r\n${authorization ? `Proxy-Authorization: ${authorization}\r\n` : ""}\r\n`);
    if (head.length) upstream.write(head);
    upstream.pipe(client); client.pipe(upstream);
  });
  upstream.on("error", () => client.destroy()); client.on("error", () => upstream.destroy());
});
await new Promise<void>((resolve) => front.listen(0, "127.0.0.1", resolve));
const frontPort = (front.address() as net.AddressInfo).port;

let last = "";
const write = () => {
  const { joined, accounts } = control();
  const machines = (Object.keys(IP) as (keyof typeof IP)[]).map((name) => ({ name: `computer-${name}-ts`, ip: IP[name], id: `machine-${name}`, account: accounts[name] ?? OWNER, online: true }));
  const value = JSON.stringify(joined
    ? { status: { state: "joined", machine: { name: `computer-${self}-ts`, ip: IP[self], id: `machine-${self}`, account: OWNER }, message: "On." }, machines, relay: { port: frontPort, credential: relay.credential } }
    : { status: { state: "notJoined", message: "Not joined." }, machines: [], relay: { port: frontPort, credential: relay.credential } });
  if (value !== last) { fs.writeFileSync(`${HOME}/standin.json`, value); last = value; }
};
write();
let seen = 0;
setInterval(() => {
  try { write(); } catch { /* the control file is being written */ }
  for (; seen < relay.asked.length; seen++) fs.appendFileSync(`${HOME}/relay.log`, `${new Date().toISOString()} CONNECT ${relay.asked[seen]}\n`);
}, 300);
fs.writeFileSync(`${HOME}/lab-env.json`, JSON.stringify({ AUTOBYTEUS_EXTENSIONS_CATALOG_URL: catalog.url, AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: catalog.publicKeyPem, PN_STANDIN_FILE: `${HOME}/standin.json` }));
console.log(`netlab ${self} ready`);
