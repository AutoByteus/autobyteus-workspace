// autobyteus-46 contract prototype: signed listing + package file + identity, with real Node crypto and the real `tar` library.
import { createRequire } from "node:module";
import { generateKeyPairSync, sign, verify, createHash } from "node:crypto";
import fs from "node:fs"; import path from "node:path";
const require = createRequire("/home/autobyteus/workspace/autobyteus-workspace/node_modules/.pnpm/tar@7.5.9/node_modules/tar/package.json");
const tar = require("/home/autobyteus/workspace/autobyteus-workspace/node_modules/.pnpm/tar@7.5.9/node_modules/tar");
const work = process.argv[2];
const out = (k, v) => console.log(k.padEnd(44), v);

// 1. A released package file: importable-package root with exactly applications/<id>/
const pkgRoot = path.join(work, "importable-package"); fs.rmSync(work, { recursive: true, force: true });
const appDir = path.join(pkgRoot, "applications", "lead-radar");
fs.mkdirSync(path.join(appDir, "ui"), { recursive: true }); fs.mkdirSync(path.join(appDir, "backend", "dist"), { recursive: true });
fs.writeFileSync(path.join(appDir, "application.json"), JSON.stringify({ manifestVersion: "5", id: "lead-radar", name: "Lead Radar" }));
fs.writeFileSync(path.join(appDir, "ui", "index.html"), "<html></html>");
fs.writeFileSync(path.join(appDir, "backend", "dist", "entry.mjs"), "export default {}");
fs.writeFileSync(path.join(pkgRoot, "README.md"), "generated");
const file = path.join(work, "lead-radar-1.0.0.tar.gz");
await tar.create({ gzip: true, file, cwd: pkgRoot, portable: true }, ["applications", "README.md"]);
const bytes = fs.readFileSync(file); const sha256 = createHash("sha256").update(bytes).digest("hex");
out("package file size / sha256", `${bytes.length} / ${sha256.slice(0, 16)}…`);

// 2. The listing, signed over exact bytes
const icon = "data:image/svg+xml;base64," + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/>').toString("base64");
const listing = { applications: [{ id: "autobyteus/lead-radar", name: "Lead Radar", description: "Finds leads.", publisher: "AutoByteus",
  version: "1.0.0", icon, requires: { manifestVersion: "5", frontendSdkContractVersion: "6", backendDefinitionContractVersion: "7" },
  packageUrl: "https://github.com/AutoByteus/autobyteus-lead-radar/releases/download/v1.0.0/lead-radar-1.0.0.tar.gz", sha256,
  futureField: { price: "9 EUR" } },
  { id: "alice/todo", name: "Todo", description: "x", publisher: "Alice", version: "2.0.0", icon,
    requires: { manifestVersion: "6", frontendSdkContractVersion: "6", backendDefinitionContractVersion: "7" }, packageUrl: "https://x/y.tar.gz", sha256 },
  { id: "bob/paid", name: "Paid", description: "x", publisher: "Bob", version: "1.0.0", icon,
    requires: { manifestVersion: "5", frontendSdkContractVersion: "6", backendDefinitionContractVersion: "7", license: "1" }, packageUrl: "https://x/z.tar.gz", sha256 }] };
const listingBytes = Buffer.from(JSON.stringify(listing, null, 2));
const { privateKey, publicKey } = generateKeyPairSync("ed25519");
const sig = sign(null, listingBytes, privateKey).toString("base64");
out("signature verifies", verify(null, listingBytes, publicKey, Buffer.from(sig, "base64")));
const tampered = Buffer.from(listingBytes); tampered[10] ^= 1;
out("tampered listing verifies", verify(null, tampered, publicKey, Buffer.from(sig, "base64")));
out("listing size with 3 entries (bytes)", listingBytes.length);

// 3. Node-side reading: supported requirements; unknown requirement => needs newer; unknown top-level field ignored
const SUPPORTED = { manifestVersion: "5", frontendSdkContractVersion: "6", backendDefinitionContractVersion: "7" };
const ID = /^[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/;
for (const e of JSON.parse(listingBytes.toString()).applications) {
  const runnable = Object.entries(e.requires).every(([k, v]) => SUPPORTED[k] === v);
  out(`entry ${e.id}`, `idValid=${ID.test(e.id)} runnable=${runnable}`);
}

// 4. Install: checksum, safe unpack (files and folders only, inside target), exactly one application with the entry's id
const target = path.join(work, "installed", "autobyteus", "lead-radar.new"); fs.mkdirSync(target, { recursive: true });
out("checksum matches entry", createHash("sha256").update(fs.readFileSync(file)).digest("hex") === listing.applications[0].sha256);
let refused = null;
await tar.extract({ file, cwd: target, strict: true, filter: (p, e) => {
  const ok = !p.startsWith("/") && !p.split("/").includes("..") && (e.type === "File" || e.type === "Directory"); if (!ok) refused ??= p; return ok; } });
const apps = fs.readdirSync(path.join(target, "applications"), { withFileTypes: true });
out("refused entries / applications found", `${refused} / ${apps.map((d) => d.name).join(",")}`);
out("exactly one app, id == entry app part", apps.length === 1 && apps[0].isDirectory() && apps[0].name === "autobyteus/lead-radar".split("/")[1]);

// 5. A hostile archive: symlink and ../ entry
const evil = path.join(work, "evil"); fs.mkdirSync(path.join(evil, "applications", "x"), { recursive: true });
fs.symlinkSync("/etc/passwd", path.join(evil, "applications", "x", "link"));
const evilFile = path.join(work, "evil.tar.gz");
await tar.create({ gzip: true, file: evilFile, cwd: evil }, ["applications"]);
const evilTarget = path.join(work, "evil-out"); fs.mkdirSync(evilTarget);
refused = null;
await tar.extract({ file: evilFile, cwd: evilTarget, strict: true, filter: (p, e) => {
  const ok = !p.startsWith("/") && !p.split("/").includes("..") && (e.type === "File" || e.type === "Directory"); if (!ok) refused ??= p; return ok; } });
out("hostile archive: refused entry", refused);

// 6. Identity: canonical application id and storage key from the stable package id (logic copied from application-bundle-identity.ts / application-storage-paths.ts)
const hex = (s) => Buffer.from(s).toString("hex");
for (const pkg of ["application-listing:autobyteus/lead-radar", "application-file:lead-radar"]) {
  const appId = `bundle-app__${hex(pkg)}__${hex("lead-radar")}`;
  const enc = encodeURIComponent(appId);
  const key = enc.length <= 200 ? enc : `bundle-app__lead-radar__${createHash("sha256").update(enc).digest("hex")}`;
  out(`storage key for ${pkg}`, `${key.slice(0, 60)}… (len ${key.length}); version-independent`);
}
