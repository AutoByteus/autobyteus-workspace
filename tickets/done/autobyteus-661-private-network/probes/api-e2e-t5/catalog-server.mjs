// API/E2E (autobyteus-661 T-5): a test-owned extensions catalog on 127.0.0.1, signed with a key made for this run
// (never AutoByteus's catalog key). Lists the packed private-network 1.0.0 package. Writes catalog-info.json
// ({url, publicKeyPem}); serves until killed.
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
const D = "/tmp/661-api/t5";
const pkg = fs.readFileSync(`${D}/ext/dist/private-network-1.0.0.tar.gz`);
const description = JSON.parse(fs.readFileSync(`${D}/ext/private-network/extension.json`, "utf8"));
const keys = generateKeyPairSync("ed25519");
const files = new Map();
const server = http.createServer((q, s) => { const b = files.get(new URL(q.url ?? "/", "http://x").pathname.slice(1)); s.statusCode = b ? 200 : 404; s.end(b ?? ""); });
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;
files.set("private-network-1.0.0.tar.gz", pkg);
const catalog = Buffer.from(JSON.stringify({ extensions: [{ ...description, packageUrl: `${base}/private-network-1.0.0.tar.gz`, sha256: createHash("sha256").update(pkg).digest("hex") }] }));
files.set("extensions-catalog.json", catalog);
files.set("extensions-catalog.json.sig", Buffer.from(sign(null, catalog, keys.privateKey).toString("base64")));
fs.writeFileSync(`${D}/catalog-info.json`, JSON.stringify({ url: `${base}/extensions-catalog.json`, publicKeyPem: keys.publicKey.export({ type: "spki", format: "pem" }).toString() }));
console.log(`catalog ${base}/extensions-catalog.json`);
