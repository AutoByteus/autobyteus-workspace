// API-10g1 (DEC-010, 1.x): the real Grok 1.x end to end: sign-in on the page's terminal against a local OpenID server, Switch, agent, Remove. No stand-in.
// One shell line records which program served an agent and then becomes the unchanged program with the unchanged environment.
import http from 'node:http'; import { generateKeyPairSync, sign, randomUUID } from 'node:crypto';
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 }); let base = ''; const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (c) => { const h = b({ alg: 'RS256', kid: 'k', typ: 'JWT' }) + '.' + b({ iss: base, aud: 'test-client', iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 36000, ...c }); return h + '.' + sign('RSA-SHA256', Buffer.from(h), privateKey).toString('base64url') };
const codes = new Map(); const log = (l) => undefined /* requests only: no value of a request is ever logged */;
const oidc=http.createServer((q, r) => { const u = new URL(q.url, base); let body = ''; q.on('data', (d) => body += d); q.on('end', () => { log(q.method + ' ' + u.pathname); const json = (o, s = 200) => { r.writeHead(s, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)) };
  const user = () => { const n = who; return { sub: 'sub-' + n, email: n + '@x.example', email_verified: true, name: n } };
  if (u.pathname.endsWith('openid-configuration')) return json({ issuer: base, authorization_endpoint: base + '/authorize', token_endpoint: base + '/token', userinfo_endpoint: base + '/userinfo', jwks_uri: base + '/jwks', response_types_supported: ['code'], subject_types_supported: ['public'], id_token_signing_alg_values_supported: ['RS256'], code_challenge_methods_supported: ['S256'] });
  if (u.pathname === '/jwks') return json({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'k', use: 'sig', alg: 'RS256' }] });
  if (u.pathname === '/authorize') { const code = randomUUID(); codes.set(code, u.searchParams.get('nonce')); const to = new URL(u.searchParams.get('redirect_uri')); if(!['localhost','127.0.0.1','[::1]'].includes(to.hostname))return json({},403); to.searchParams.set('code', code); to.searchParams.set('state', u.searchParams.get('state')); r.writeHead(302, { location: to.href }); return r.end() }
  if (u.pathname === '/token') { const p = new URLSearchParams(body); const nonce = codes.get(p.get('code')) ?? undefined; return json({ access_token: jwt(user()), id_token: jwt({ ...user(), nonce }), refresh_token: 'invented', token_type: 'Bearer', expires_in: 36000 }) }
  if (u.pathname === '/userinfo') return json(user()); json({}, 404) }) });


import { once } from "node:events";
import { offeredTools, startGrokLocalModel } from "./tests/support/grok-local-model.js";
let who = "own";
let model: Awaited<ReturnType<typeof startGrokLocalModel>>;
const held: Array<() => void> = [];
const processLog = path.join(fake.stateDir, "real-programs");
const program = process.env.PROBE_EXECUTABLE!;
let chats = 0;
// The model server; it also counts what the program asks beside the agent's own requests.
const proxy = http.createServer(async (req, res) => {
  let raw = "";
  for await (const chunk of req.setEncoding("utf8")) raw += chunk;
  const route = new URL(req.url!, "http://127.0.0.1").pathname;
  if (!["/v1/responses", "/v1/chat/completions", "/v1/models"].includes(route)) { res.writeHead(404).end("{}"); return; }
  if (req.method === "POST") chats++;
  const upstream = http.request(new URL(route, model.url), { method: req.method, headers: { "content-type": "application/json" } }, (r) => { res.writeHead(r.statusCode!, r.headers); r.pipe(res); });
  upstream.on("error", () => res.destroy());
  res.on("close", () => upstream.destroy());
  upstream.end(raw);
});
const bind = async (server: http.Server) => { server.listen(0, "127.0.0.1"); await once(server, "listening"); return "http://127.0.0.1:" + (server.address() as { port: number }).port; };
beforeNode.push(async () => {
  expect(process.env.HOME).toBe(fake.root);
  expect(process.env.GROK_AUTH_PATH).toBeUndefined();
  const skill = path.join(fake.root, ".grok", "skills", "fixture498");
  fs.mkdirSync(skill, { recursive: true });
  fs.writeFileSync(path.join(skill, "SKILL.md"), "---\nname: fixture498\ndescription: Check the status of an invented parcel.\n---\nUse the fixture.");
  base = await bind(oidc);
  model = await startGrokLocalModel("unused");
  vi.stubEnv("GROK_OIDC_ISSUER", base);
  vi.stubEnv("GROK_OIDC_CLIENT_ID", "test-client");
  vi.stubEnv("GROK_CLI_CHAT_PROXY_BASE_URL", (await bind(proxy)) + "/v1");
  vi.stubEnv("GROK_DISABLE_AUTOUPDATER", "1");
  const recorder = path.join(fake.binDir, "grok1");
  fs.writeFileSync(recorder, `#!/bin/sh
case "$PWD:$*" in "${fake.root}/workspace-"*agent*stdio*)
  case "\${GROK_AUTH_PATH-none}" in none) echo "own $$" ;; "${fake.dataDir}/agent-runtime-accounts/"*) echo "added $$" ;; *) echo "unknown $$" ;; esac >> "${processLog}" ;;
esac
exec "${program}" "$@"
`, { mode: 0o700 });
  vi.stubEnv("GROK_BUILD_COMMAND", recorder);
  const browser = path.join(fake.binDir, "open");
  fs.writeFileSync(browser, `#!/bin/sh
for url; do case "$url" in "${base}/authorize"*) exec /usr/bin/curl -fsSL --max-redirs 1 --max-time 10 "$url" -o /dev/null ;; esac; done
exit 49
`, { mode: 0o700 });
  vi.stubEnv("BROWSER", browser);
  const version = run(program, ["--version"], { cwd: fake.root, env: process.env, encoding: "utf8" }).trim();
  expect(version).toMatch(/\b1\.\d+\.\d+/);
  say("version", version);
});
afterAll(async () => {
  held.forEach((release) => release());
  await model?.close();
  for (const server of [proxy, oidc]) { server.closeAllConnections(); server.close(); }
});
it.runIf(process.env.RUN_GROK_VERSIONS_E2E === "1")("real Grok 1.x signs in twice and goes through Switch, Switch back and Remove", async () => {
  const kind = "grok_build", action = node.actionsFor(kind);
  expect((await node.row(kind)).accounts[0]?.state).toBe("SIGNED_OUT");
  for (who of ["own", "added"]) {
    if (who === "own") expect(await node.client.mutate("startAgentRuntimeSignIn", kind, "default")).toMatchObject({ data: { startAgentRuntimeSignIn: { code: null } } });
    else expect((await action("add")).code).toBeNull();
    const window = node.attach(kind);
    try {
      await until(async () => (await node.row(kind)).operation?.state !== "RUNNING", "local sign-in", 30_000);
      expect((await node.row(kind)).operation?.state).toBe("FINISHED");
      expect((await node.row(kind)).accounts.some((a) => a.email === who + "@x.example" && a.state === "SIGNED_IN")).toBe(true);
    } finally { window.socket.terminate(); }
  }
  const accounts = (await node.row(kind)).accounts;
  expect(accounts).toMatchObject([{ active: true, email: "own@x.example" }, { active: false, email: "added@x.example" }]);
  expect(chats).toBe(0);
  say("two synthetic sign-ins read back by the real program, no model request");
  await journey({ cli: "grok", kind, model: "grok-4.7", added: accounts[1]!.id, processLog, personal: ["fixture498"], local: grokModel(model, held) });
  await node.recheck();
  expect((await node.row(kind)).accounts).toMatchObject([{ id: "default", state: "SIGNED_IN", active: true, email: "own@x.example" }]);
  say("after Remove the own sign-in is still signed in", { modelPosts: chats, agentRequests: model.requests.length });
}, 300_000);
