import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { once } from "node:events";
import http from "node:http";
import https from "node:https";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, it, expect } from "vitest";
import { testVaultAccessKeyPath } from "autobyteus-ts/secrets/test-shared-vault.js";
import { hardenWindowsAcl } from "autobyteus-ts/secrets/vault/windows-exclusive-acl.js";
import { SharedVaultClient } from "autobyteus-ts/secrets/shared-vault-client.js";
import { configureFileToolDeniedPaths, resolveFileToolPath } from "autobyteus-ts/tools/file/workspace-path-utils.js";
import { selectSecretVaultSource, TEST_VAULT_IGNORED_ON_REAL_APP_DATA } from "../../../../src/secret-management/secret-vault-source.js";
import { ApplicationDatabaseLocation } from "../../../../src/config/application-database-location.js";
import { NodeCertificate, nodeCertificateDirectory } from "../../../../src/node-https/node-certificate.js";

describe("address-selected test keys (C8)", () => {
  let home: string;
  let file: string;
  beforeEach(() => {
    home = fs.mkdtempSync(path.join(os.tmpdir(), "shared-test-home-"));
    file = testVaultAccessKeyPath(home);
    fs.mkdirSync(path.dirname(file), { mode: 0o700 });
  });
  afterEach(() => {
    configureFileToolDeniedPaths([]);
    fs.rmSync(home, { recursive: true, force: true });
  });
  const select = (testVaultSetting: string, appDataDir = home) => selectSecretVaultSource({
    testVaultSetting, appDataDir, databaseLocation: ApplicationDatabaseLocation.fromConfiguredFileUrl("file:app.db", home),
  }, { homeDir: home, platform: process.platform });
  const write = (value: string) => {
    fs.writeFileSync(file, value, { mode: 0o600 });
    hardenWindowsAcl(file);
  };

  it("ignores even an invalid address on real app data, including an alias", () => {
    const real = path.join(home, ".autobyteus", "server-data");
    fs.mkdirSync(real, { recursive: true });
    const alias = path.join(home, "alias");
    fs.symlinkSync(real, alias, "junction");
    for (const dir of [real, alias]) {
      const result = select("invalid", dir);
      expect(result.notice).toBe(TEST_VAULT_IGNORED_ON_REAL_APP_DATA);
      expect(result.testTarget).toBeUndefined();
    }
  });

  it("rejects a folder or HTTP, missing, partial and non-private access files before connecting", () => {
    const address = "https://studio.invalid";
    for (const bad of [home, "http://localhost", "https://user:password@other.invalid"]) {
      expect(() => select(bad)).toThrow("TEST_VAULT_ADDRESS_INVALID");
    }
    expect(() => select(address)).toThrow("TEST_VAULT_ACCESS_KEY_INVALID");
    write("incomplete");
    expect(() => select(address)).toThrow("TEST_VAULT_ACCESS_KEY_INVALID");
    if (process.platform !== "win32") {
      write("vak_" + "s".repeat(43) + "." + "f".repeat(43));
      fs.chmodSync(file, 0o644);
      expect(() => select(address)).toThrow("TEST_VAULT_ACCESS_KEY_INVALID");
    }
  });

  it("denies both paths to file tools even when they are created later", () => {
    const directory = nodeCertificateDirectory(home);
    configureFileToolDeniedPaths([file, directory]);
    write("placeholder");
    new NodeCertificate(home).ensure();
    for (const target of [file, path.join(directory, "node.pem")]) expect(() => resolveFileToolPath({ agentId: "test" }, target)).toThrow();
    expect(resolveFileToolPath({ agentId: "test" }, path.join(home, "other"))).toContain("other");
  });

  it("uses the owner-only file and a pinned local stand-in, without putting the value in the target or result metadata", async () => {
    const certificate = new NodeCertificate(home);
    const fingerprint = certificate.ensure();
    const marker = "throwaway-test-only";
    const bearer = "vak_" + "s".repeat(43);
    write(bearer + "." + fingerprint + "\n");
    const id = "provider.deepseek.api-key";
    const key = { label: "Test", addedAt: null };
    const seen: string[] = [];
    const server = https.createServer(certificate.tls!, (req, res) => {
      if (req.headers.authorization !== "Bearer " + bearer) { res.writeHead(401).end(); return; }
      seen.push(req.method + " " + req.url);
      req.resume();
      res.end(JSON.stringify(req.method === "GET"
        ? { node: { name: "Synthetic" }, keyrings: [{ id, organizations: [{ id: "one", label: key.label, key: { addedAt: key.addedAt } }], inUse: "one" }] }
        : { ...key, organizationId: "one", value: marker }));
    });
    const provider = http.createServer((req, res) => {
      req.resume();
      const accepted = req.headers.authorization === "Bearer " + marker;
      res.writeHead(accepted ? 204 : 401).end();
    });
    try {
      server.listen(0, "127.0.0.1");
      await once(server, "listening");
      provider.listen(0, "127.0.0.1");
      await once(provider, "listening");
      const address = "https://127.0.0.1:" + (server.address() as AddressInfo).port;
      const source = select(address);
      const client = new SharedVaultClient(source.testTarget!, async () => "Here");
      const resolved = await client.resolve(id);
      const endpoint = "http://127.0.0.1:" + (provider.address() as AddressInfo).port;
      const callProvider = (token: string) => fetch(endpoint, {
        method: "POST", headers: { authorization: "Bearer " + token, connection: "close" },
      });
      expect((await callProvider("wrong")).status).toBe(401);
      expect((await callProvider(resolved.value.revealToTrustedConsumer())).status).toBe(204);
      expect(JSON.stringify(source).includes(bearer)).toBe(false);
      expect(JSON.stringify(resolved).includes(marker)).toBe(false);
      expect(seen).toEqual(["GET /rest/vault/shared/keyrings", "POST /rest/vault/shared/read"]);
    } finally {
      provider.close();
      server.close();
    }
  });
});
