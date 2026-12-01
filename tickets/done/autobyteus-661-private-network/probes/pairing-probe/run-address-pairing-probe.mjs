// autobyteus-661 probe (throwaway, not product code): pairing by plain address with node keys (decisions D-2…D-5),
// no private network, so no network-proven caller. Four test nodes on 127.0.0.1 in this process; no founder data.
//
//   node run-address-pairing-probe.mjs
//
// Checks: own nodes pair in one click by address; someone else's node: Pair → pending (shows the address) → Accept;
// the acceptance is confirmed by a signed call back to the address A typed, so a forged acceptance is refused;
// Reject / Cancel; signed requests and their refusals; Unpair tells the other side; the one-time transition of
// today's peers.json (shared secrets) and ENABLE_REMOTE_COLLABORATION to "Pair again" (synthesized files).
import { createHash, createPublicKey, generateKeyPairSync, randomBytes, sign, verify } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const MAX_SKEW_MS = 300_000;
const GRANT_TTL_MS = 10 * 60_000;
const json = (res, status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
const readBody = async (req) => { let raw = ''; for await (const c of req) raw += c; return raw; };
const sha = (s) => createHash('sha256').update(s).digest('hex');

class AddressNode {
  constructor(name) {
    this.name = name;
    const { publicKey, privateKey } = generateKeyPairSync('ed25519');
    this.privateKey = privateKey;
    this.publicKey = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
    this.nodeId = `srv_${randomBytes(6).toString('hex')}`;
    this.peers = new Map();       // nodeId -> { nodeId, name, publicKey, address, machine: null, account: null, role }
    this.grants = new Map();      // grant -> { role, expiresAt, used }
    this.pending = [];            // { id, identity, address }
    this.outstanding = new Map(); // requestId -> the address A typed (A asked to pair with the node there)
    this.declined = new Set();
    this.startedAt = Date.now();
    this.nonces = new Map();    // nonce -> seen at (kept 2 × window)
  }
  // `addresses`: where the other node may reach this one, in this node's order of preference (an unreachable alias first, as a Docker alias can be).
  identity() { return { nodeId: this.nodeId, name: this.name, publicKey: this.publicKey, addresses: ['127.0.0.1:1', this.address] }; }
  // The receiver keeps the first address that answers as the asking node (today's identity probe: the exempt status route).
  async firstAnswering(addresses, nodeId) {
    for (const a of addresses ?? []) { const r = await this.post(a, '/status', {}); if (r.status === 200 && r.body.nodeId === nodeId) return a; }
    return null;
  }
  async start() {
    this.server = http.createServer((req, res) => this.handle(req, res).catch((e) => json(res, 500, { error: e.message })));
    await new Promise((r) => this.server.listen(0, '127.0.0.1', r));
    this.address = `127.0.0.1:${this.server.address().port}`;
  }
  stop() { this.server.close(); }

  signed(method, p, body, { nodeId = this.nodeId, privateKey = this.privateKey, timestamp = Date.now(), to, nonce = randomBytes(16).toString('base64url') } = {}) {
    const raw = JSON.stringify(body);
    const sig = sign(null, Buffer.from(`${nodeId}\n${to}\n${timestamp}\n${nonce}\n${method}\n${p}\n${sha(raw)}`), privateKey).toString('base64');
    return { raw, headers: { 'x-node-id': nodeId, 'x-to': to, 'x-timestamp': String(timestamp), 'x-nonce': nonce, 'x-signature': sig } };
  }
  check(req, raw) {
    const peer = this.peers.get(req.headers['x-node-id']);
    if (!peer) return { ok: false, reason: 'not paired' };
    const ts = Number(req.headers['x-timestamp']); const to = req.headers['x-to']; const nonce = req.headers['x-nonce'];
    if (to !== this.nodeId) return { ok: false, reason: 'not for this node' };
    if (!(Math.abs(Date.now() - ts) <= MAX_SKEW_MS)) return { ok: false, reason: 'stale timestamp' };
    if (ts < this.startedAt) return { ok: false, reason: 'before this node started' };
    const key = createPublicKey({ key: Buffer.from(peer.publicKey, 'base64'), format: 'der', type: 'spki' });
    let good = false;
    try { good = verify(null, Buffer.from(`${peer.nodeId}\n${to}\n${ts}\n${nonce}\n${req.method}\n${req.url}\n${sha(raw)}`), key, Buffer.from(req.headers['x-signature'] ?? '', 'base64')); } catch { good = false; }
    if (!good) return { ok: false, reason: 'bad signature' };
    if (this.nonces.has(nonce)) return { ok: false, reason: 'nonce already used' };
    this.nonces.set(nonce, Date.now());
    return { ok: true, peer };
  }
  async post(address, p, body, headers = {}) {
    const raw = typeof body === 'string' ? body : JSON.stringify(body);
    return new Promise((resolve) => {
      const [host, port] = address.split(':');
      const req = http.request({ host, port, path: p, method: 'POST', headers: { 'content-type': 'application/json', ...headers } }, async (res) => {
        const text = await readBody(res); let b; try { b = JSON.parse(text); } catch { b = { raw: text }; }
        resolve({ status: res.statusCode, body: b });
      });
      req.on('error', (e) => resolve({ status: 0, body: { error: e.message } }));
      req.end(raw);
    });
  }
  toOf(address) { return [...this.peers.values()].find((x) => x.address === address)?.nodeId ?? 'unknown'; }
  async signedPost(address, p, body, as = {}) { const s = this.signed('POST', p, body, { to: this.toOf(address), ...as }); this.lastSigned = s; return this.post(address, p, s.raw, s.headers); }

  // ---- what arrives from other nodes (plain address: there is no network-proven caller) ----
  async handle(req, res) {
    const raw = await readBody(req); const body = raw ? JSON.parse(raw) : {};
    if (req.url === '/status') return json(res, 200, { nodeId: this.nodeId });
    if (req.url === '/pair') {
      const reach = await this.firstAnswering(body.addresses, body.nodeId);
      if (!reach) return json(res, 400, { error: 'none of the addresses answers as that node' });
      const held = this.peers.get(body.nodeId);
      if (held?.publicKey && held.publicKey !== body.publicKey) return json(res, 409, { error: 'already paired with another key: Unpair it first' });
      if (body.grant) { // case 1: own nodes, one click (the AutoByteus app controlling both made this grant)
        const g = this.grants.get(body.grant);
        if (!g || g.used || Date.now() > g.expiresAt) return json(res, 403, { error: 'grant invalid, used or expired' });
        if (g.forNodeId && g.forNodeId !== body.nodeId) return json(res, 403, { error: 'grant is for another node' });
        g.used = true;
        this.peers.set(body.nodeId, { nodeId: body.nodeId, name: body.name, publicKey: body.publicKey, address: reach, machine: null, account: null, role: g.role });
        return json(res, 200, { paired: true, ...this.identity() });
      }
      const id = randomBytes(4).toString('hex'); // case 2: someone else's node: waits for Accept, shows the address
      this.pending.push({ id, requestId: body.requestId, identity: { nodeId: body.nodeId, name: body.name, publicKey: body.publicKey }, address: reach });
      return json(res, 202, { pending: true });
    }
    if (req.url === '/pair-accepted') { // B accepted; A confirms with a signed call to the address A typed
      const typed = this.outstanding.get(body.requestId);
      if (!typed) return json(res, 403, { error: 'no outstanding request with that id' });
      const candidate = { nodeId: body.nodeId, name: body.name, publicKey: body.publicKey, address: typed, machine: null, account: null, role: 'teammate' };
      this.peers.set(candidate.nodeId, candidate);
      const confirm = await this.signedPost(typed, '/pair-confirm', { nodeId: this.nodeId });
      if (confirm.status !== 200 || confirm.body.nodeId !== candidate.nodeId) { this.peers.delete(candidate.nodeId); return json(res, 403, { error: 'acceptance not confirmed by the node at the typed address' }); }
      this.outstanding.delete(body.requestId);
      return json(res, 200, { paired: true });
    }
    if (req.url === '/pair-rejected') {
      const typed = this.outstanding.get(body.requestId);
      if (!typed) return json(res, 403, { error: 'no outstanding request with that id' });
      this.outstanding.delete(body.requestId); this.declined.add(typed); return json(res, 200, { noted: true });
    }
    if (req.url === '/pair-confirm' || req.url === '/collab/hello') {
      const c = this.check(req, raw);
      if (!c.ok) return json(res, 401, { error: c.reason });
      return json(res, 200, req.url === '/pair-confirm' ? { nodeId: this.nodeId } : { hello: `from ${this.name} to ${c.peer.name}` });
    }
    if (req.url === '/unpaired') {
      const c = this.check(req, raw);
      if (!c.ok) return json(res, 401, { error: c.reason });
      this.peers.delete(c.peer.nodeId); return json(res, 200, { removed: c.peer.nodeId });
    }
    return json(res, 404, { error: 'unknown' });
  }

  // ---- the owner's actions (what the AutoByteus app would call) ----
  mintGrant(role = 'own', ttl = GRANT_TTL_MS, forNodeId = null) { const g = randomBytes(24).toString('base64url'); this.grants.set(g, { role, forNodeId, expiresAt: Date.now() + ttl, used: false }); return g; }
  // createPairingGrant also answers this node's own ordered addresses, so the asker can find one it reaches (CR-002).
  grantFor(askerNodeId) { return { grant: this.mintGrant('own', GRANT_TTL_MS, askerNodeId), addresses: ['127.0.0.1:1', this.address], nodeId: this.nodeId }; }
  async pairWithGrant(g) {
    const target = await this.firstAnswering(g.addresses, g.nodeId);
    if (!target) return { status: 0, body: { error: 'none of its addresses answers as that node' } };
    return this.pairWith(target, g.grant);
  }
  async pairWith(address, grant) {
    const r = await this.post(address, '/pair', { ...this.identity(), grant });
    if (r.status === 200) this.peers.set(r.body.nodeId, { nodeId: r.body.nodeId, name: r.body.name, publicKey: r.body.publicKey, address, machine: null, account: null, role: 'own' });
    return r;
  }
  async ask(address) { const requestId = randomBytes(16).toString('base64url'); this.outstanding.set(requestId, address); this.lastRequestId = requestId; return this.post(address, '/pair', { ...this.identity(), requestId }); }
  cancel(requestId) { this.outstanding.delete(requestId); }
  async accept(id) {
    const p = this.pending.find((x) => x.id === id); this.pending = this.pending.filter((x) => x !== p);
    this.peers.set(p.identity.nodeId, { ...p.identity, address: p.address, machine: null, account: null, role: 'teammate' });
    const r = await this.post(p.address, '/pair-accepted', { ...this.identity(), requestId: p.requestId });
    if (r.status !== 200) this.peers.delete(p.identity.nodeId); // withdrawn on A's side → nothing stored
    return r;
  }
  async reject(id) { const p = this.pending.find((x) => x.id === id); this.pending = this.pending.filter((x) => x !== p); return this.post(p.address, '/pair-rejected', { requestId: p.requestId }); }
  async unpair(nodeId) { const peer = this.peers.get(nodeId); const r = await this.signedPost(peer.address, '/unpaired', {}); this.peers.delete(nodeId); return r; }
}

// ---------- the one-time transition (D-3, D-4), as a sealed migration would do it, on synthesized files ----------
function transitionOldPeers(dataDir) {
  const peersFile = path.join(dataDir, 'remote-collaboration', 'peers.json');
  const old = JSON.parse(fs.readFileSync(peersFile, 'utf8'));
  // Keep what the Nodes list shows; drop the shared secret; the node shows "Pair again".
  const kept = old.peers.map(({ nodeId, name, baseUrl, addedAt }) => ({ nodeId, name, baseUrl, addedAt }));
  fs.writeFileSync(`${peersFile}.tmp`, JSON.stringify({ peers: kept }, null, 2)); fs.renameSync(`${peersFile}.tmp`, peersFile);
  const envFile = path.join(dataDir, '.env');
  const lines = fs.readFileSync(envFile, 'utf8').split('\n').filter((l) => !l.startsWith('ENABLE_REMOTE_COLLABORATION='));
  fs.writeFileSync(`${envFile}.tmp`, lines.join('\n')); fs.renameSync(`${envFile}.tmp`, envFile);
  return kept;
}

// ---------- the checks ----------
const results = [];
const checkThat = (name, ok, detail = '') => { results.push({ name, ok: Boolean(ok) }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`); };

const mac = new AddressNode('ryan-mac'); const docker = new AddressNode('docker-8001');
const bob = new AddressNode('bob-laptop'); const mallory = new AddressNode('mallory');
for (const n of [mac, docker, bob, mallory]) await n.start();

// Own nodes, one click by address
const g = docker.mintGrant('own');
let r = await mac.pairWith(docker.address, g);
checkThat('own nodes: one click by address pairs both sides', r.status === 200 && mac.peers.has(docker.nodeId) && docker.peers.has(mac.nodeId));
checkThat('the receiver keeps the first address that answers as the asker (skips the unreachable one)', docker.peers.get(mac.nodeId)?.address === mac.address, docker.peers.get(mac.nodeId)?.address);
const fourth = new AddressNode('docker-8004'); await fourth.start();
r = await mac.pairWithGrant(fourth.grantFor(mac.nodeId));
checkThat('one click with the grant\'s address list: the asker finds an address that answers as the target', r.status === 200 && mac.peers.get(fourth.nodeId)?.address === fourth.address, mac.peers.get(fourth.nodeId)?.address);
r = await bob.pairWith(fourth.address, fourth.grantFor(mac.nodeId).grant);
checkThat('a grant made for one node is refused for another', r.status === 403, r.body.error);
const impostor = new AddressNode('impostor'); await impostor.start(); impostor.nodeId = mac.nodeId; // claims mac's nodeId with its own key
await impostor.ask(fourth.address);
checkThat("a pair request claiming a paired node's ID with another key is refused (no takeover by Accept)", fourth.pending.length === 0 && fourth.peers.get(mac.nodeId)?.publicKey === mac.publicKey);
r = await impostor.pairWith(fourth.address, fourth.mintGrant('own'));
checkThat('the grant path cannot replace a paired node\'s key either', r.status === 409 || r.status === 403, r.body.error);
impostor.stop(); fourth.stop();
r = await mallory.post(bob.address, '/pair', { ...mallory.identity(), addresses: [docker.address], requestId: 'x' });
checkThat('a pair request whose addresses answer as another node is refused', r.status === 400, r.body.error);
r = await mac.signedPost(docker.address, '/collab/hello', { ping: 1 }); checkThat('signed request mac → docker works', r.status === 200, r.body.hello);
r = await docker.signedPost(mac.address, '/collab/hello', { ping: 1 }); checkThat('signed request docker → mac works', r.status === 200, r.body.hello);
r = await bob.pairWith(docker.address, g); checkThat('a used grant is refused', r.status === 403);
r = await bob.pairWith(docker.address, docker.mintGrant('own', -1)); checkThat('an expired grant is refused', r.status === 403);

// Refusals of signed requests
r = await bob.signedPost(docker.address, '/collab/hello', {}); checkThat('an unpaired node is refused', r.status === 401, r.body.error);
r = await mac.signedPost(docker.address, '/collab/hello', {}, { timestamp: Date.now() - 6 * 60_000 }); checkThat('a stale request is refused', r.status === 401, r.body.error);
r = await mac.signedPost(docker.address, '/collab/hello', { once: 1 }); const replay = mac.lastSigned;
r = await mac.post(docker.address, '/collab/hello', replay.raw, replay.headers); checkThat('a replayed request (same nonce) is refused', r.status === 401, r.body.error);
const toDocker = mac.signed('POST', '/collab/hello', { x: 1 }, { to: docker.nodeId });
r = await mac.post(docker.address, '/collab/hello', toDocker.raw, toDocker.headers); checkThat('the original request is accepted', r.status === 200);
r = await mallory.signedPost(docker.address, '/collab/hello', {}, { nodeId: mac.nodeId, to: docker.nodeId }); checkThat("another node claiming mac's ID without mac's key is refused", r.status === 401, r.body.error);
r = await mallory.signedPost(docker.address, '/collab/hello', {}, { nodeId: mac.nodeId, privateKey: mac.privateKey, to: docker.nodeId });
checkThat("over a plain address, mac's stolen key works from another node (no machine binding: known limit)", r.status === 200);

// A request made for docker, presented by someone to another of mac's peers, is refused ('not for this node')
const third = new AddressNode('docker-8003'); await third.start();
await mac.pairWith(third.address, third.mintGrant('own'));
r = await third.post(third.address, '/collab/hello', toDocker.raw, toDocker.headers);
checkThat("a request signed for docker, replayed to mac's other peer, is refused", r.status === 401, r.body.error);
const early = mac.signed('POST', '/collab/hello', {}, { to: third.nodeId, timestamp: third.startedAt - 1000 });
r = await mac.post(third.address, '/collab/hello', early.raw, early.headers); checkThat('a request timestamped before the receiver started is refused', r.status === 401, r.body.error);
third.stop();

// Someone else's node: Pair → pending (address shown) → Accept, confirmed back at the typed address
r = await bob.ask(docker.address);
checkThat("someone else's node: Pair leaves a pending request", r.status === 202 && docker.pending.length === 1);
checkThat('the pending request shows the asking address', docker.pending[0]?.address === bob.address, docker.pending[0]?.address);
r = await docker.accept(docker.pending[0].id);
checkThat('Accept pairs both sides as teammates', r.status === 200 && bob.peers.get(docker.nodeId)?.role === 'teammate' && docker.peers.get(bob.nodeId)?.role === 'teammate');
r = await bob.signedPost(docker.address, '/collab/hello', {}); checkThat('teammate collaboration works', r.status === 200);

// A forged acceptance: mallory claims to be the node at an address bob asked, but holds no record there
await bob.ask(mac.address); mac.pending = []; // mac's owner never accepted
r = await mallory.post(bob.address, '/pair-accepted', { ...mallory.identity(), requestId: bob.lastRequestId }); // even with the id leaked
checkThat('a forged acceptance is refused (the node at the typed address does not confirm)', r.status === 403 && !bob.peers.has(mallory.nodeId), r.body.error);
r = await mallory.post(bob.address, '/pair-accepted', { ...mallory.identity(), requestId: 'made-up' });
checkThat('an acceptance with an unknown request id is refused', r.status === 403);

// Reject and Cancel
await mallory.ask(docker.address); r = await docker.reject(docker.pending[0].id);
checkThat('Reject: the asker sees declined, nothing stored', r.status === 200 && mallory.declined.has(docker.address) && !docker.peers.has(mallory.nodeId) && !mallory.peers.has(docker.nodeId));
await mallory.ask(mac.address); mallory.cancel(mallory.lastRequestId); r = await mac.accept(mac.pending.at(-1).id);
checkThat('Cancel: a later Accept is refused as withdrawn, nothing stored on either side', r.status === 403 && !mac.peers.has(mallory.nodeId) && !mallory.peers.has(mac.nodeId));

// Unpair tells the other side
r = await bob.unpair(docker.nodeId);
checkThat('Unpair removes both records (/unpaired, signed)', r.status === 200 && !docker.peers.has(bob.nodeId) && !bob.peers.has(docker.nodeId));
r = await bob.signedPost(docker.address, '/collab/hello', {}); checkThat('after Unpair, requests are refused', r.status === 401);

// Transition of today's data (synthesized in the shape of the founder's: 3 paired peers, the switch true)
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sd661-transition-'));
fs.mkdirSync(path.join(dataDir, 'remote-collaboration'));
fs.writeFileSync(path.join(dataDir, 'remote-collaboration', 'peers.json'), JSON.stringify({ peers: [
  { nodeId: 'srv_a', name: 'docker-8001', baseUrl: 'http://127.0.0.1:8001', addedAt: '2026-10-01T10:00:00.000Z', peerSecret: 'x'.repeat(43) },
  { nodeId: 'srv_b', name: 'docker-8003', baseUrl: 'http://127.0.0.1:8003', addedAt: '2026-10-02T10:00:00.000Z', peerSecret: 'y'.repeat(43) },
  { nodeId: 'srv_c', name: 'ryan-ai-linux', baseUrl: 'http://100.64.0.9:8000', addedAt: '2026-10-03T10:00:00.000Z', peerSecret: 'z'.repeat(43) } ] }));
fs.writeFileSync(path.join(dataDir, '.env'), 'OTHER_SETTING=1\nENABLE_REMOTE_COLLABORATION=true\nAUTOBYTEUS_X=2\n');
const kept = transitionOldPeers(dataDir);
const after = fs.readFileSync(path.join(dataDir, 'remote-collaboration', 'peers.json'), 'utf8');
checkThat('transition: the 3 nodes stay listed (name, address, nodeId)', kept.length === 3 && kept.every((p) => p.nodeId && p.name && p.baseUrl));
checkThat('transition: no shared secret is left', !after.includes('peerSecret'));
const env = fs.readFileSync(path.join(dataDir, '.env'), 'utf8');
checkThat('transition: ENABLE_REMOTE_COLLABORATION is deleted, other settings unchanged', !env.includes('ENABLE_REMOTE_COLLABORATION') && env.includes('OTHER_SETTING=1') && env.includes('AUTOBYTEUS_X=2'));
fs.rmSync(dataDir, { recursive: true, force: true });

for (const n of [mac, docker, bob, mallory]) n.stop();
const failed = results.filter((x) => !x.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
