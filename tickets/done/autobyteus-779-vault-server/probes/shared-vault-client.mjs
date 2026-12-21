// Prototype of the connected node's shared-vault client (data contract C4, C6). No dependencies, so it also runs
// inside a Docker node. Disposable: it validates the contract, it is not the implementation.
import net from "node:net";

export const LIST_MAX_AGE_MS = 60_000;
export const VALUE_MAX_OUTAGE_MS = 24 * 60 * 60_000;

const inCidr4 = (ip, base, bits) => {
  const toInt = (a) => a.split(".").reduce((n, p) => (n << 8) + Number(p), 0) >>> 0;
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (toInt(ip) & mask) === (toInt(base) & mask);
};

/** C6 transport rule. Returns null when allowed, otherwise the reason. `vpnRanges`: the in-use VPN's IPv4 ranges. */
export const transportRefusal = (address, vpnRanges = []) => {
  const url = new URL(address);
  if (url.protocol === "https:") return null;
  if (url.protocol !== "http:") return `unsupported address ${url.protocol}`;
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (host === "localhost" || host === "host.docker.internal" || host === "::1") return null;
  if (host.endsWith(".ts.net")) return null;
  if (net.isIPv4(host)) {
    if (inCidr4(host, "127.0.0.0", 8) || inCidr4(host, "100.64.0.0", 10)) return null;
    if (vpnRanges.some(([b, n]) => inCidr4(host, b, n))) return null;
  }
  if (net.isIPv6(host) && host.startsWith("fd7a:115c:a1e0:")) return null;
  return `keys would travel unencrypted to ${host}: use https, this computer, or your private network`;
};

export class SharedVaultError extends Error {
  constructor(code, message, status) { super(message); this.code = code; this.status = status; }
}

/** One connected vault. Holds the list and values in memory only (C6). */
export class SharedVaultClient {
  constructor({ address, accessKey, keyChoices = {}, now = () => Date.now(), vpnRanges = [] }) {
    const refused = transportRefusal(address, vpnRanges);
    if (refused) throw new SharedVaultError("VAULT_TRANSPORT_REFUSED", refused, 0);
    this.address = address.replace(/\/$/, "");
    this.accessKey = accessKey;
    this.keyChoices = keyChoices;
    this.now = now;
    this.list = null;          // { at, body }
    this.values = new Map();   // keyId -> { changedAt, value, label, confirmedAt }
    this.requests = 0;
  }

  async call(method, path, body) {
    this.requests += 1;
    const response = await fetch(`${this.address}/rest/vault/shared${path}`, {
      method,
      headers: { authorization: `Bearer ${this.accessKey}`, ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(5_000),
    });
    const text = await response.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch { json = null; }
    if (!response.ok) {
      const code = json?.code ?? `HTTP_${response.status}`;
      // Revoked or wrong key, a node without the feature, sharing off: drop everything held from this vault (UC-010).
      if (response.status === 401 || code === "VAULT_SHARING_OFF") this.dropAll();
      throw new SharedVaultError(code, json?.message ?? text.slice(0, 120), response.status);
    }
    return json;
  }

  dropAll() { this.list = null; this.values.clear(); }

  async keyrings({ force = false } = {}) {
    if (!force && this.list && this.now() - this.list.at < LIST_MAX_AGE_MS) return this.list.body;
    try {
      const body = await this.call("GET", "/keyrings");
      this.list = { at: this.now(), body };
      for (const [keyId, held] of this.values) {
        const key = body.keyrings.flatMap((r) => r.keys).find((k) => k.id === keyId);
        if (!key || key.changedAt !== held.changedAt) this.values.delete(keyId); // changed or removed
        else held.confirmedAt = this.now();
      }
      return body;
    } catch (error) {
      if (error instanceof SharedVaultError && error.status !== 0 && error.code !== "UNREACHABLE") throw error;
      throw new SharedVaultError("VAULT_UNREACHABLE", `vault server not reachable (${this.address})`, 0);
    }
  }

  /** The value a run takes when it starts (REQ-003): this node's own choice, else the sharing node's key in use. */
  async resolve(keyringId) {
    let body;
    try {
      body = await this.keyrings();
    } catch (error) {
      if (error.code !== "VAULT_UNREACHABLE") throw error;
      return this.heldDuringOutage(keyringId, error);
    }
    const keyring = body.keyrings.find((r) => r.id === keyringId);
    if (!keyring) throw new SharedVaultError("VAULT_KEYRING_EMPTY", `no key for ${keyringId} in ${this.address}`, 0);
    const keyId = this.keyChoices[keyringId] ?? keyring.inUse;
    if (!keyId) throw new SharedVaultError("VAULT_NO_KEY_IN_USE", `no key in use for ${keyringId} in ${this.address}`, 0);
    const held = this.values.get(keyId);
    if (held) return { keyId, label: held.label, value: held.value };
    let read;
    try {
      read = await this.call("POST", "/read", { keyring: keyringId, keyId });
    } catch (error) {
      if (error.code !== "VAULT_KEY_NOT_FOUND") throw error;
      await this.keyrings({ force: true }); // removed meanwhile: refresh once, then report
      throw error;
    }
    this.values.set(keyId, { changedAt: read.changedAt, value: read.value, label: read.label, confirmedAt: this.now() });
    return { keyId, label: read.label, value: read.value };
  }

  heldDuringOutage(keyringId, error) {
    const keyring = this.list?.body.keyrings.find((r) => r.id === keyringId);
    const keyId = this.keyChoices[keyringId] ?? keyring?.inUse;
    const held = keyId ? this.values.get(keyId) : null;
    if (held && this.now() - held.confirmedAt < VALUE_MAX_OUTAGE_MS) return { keyId, label: held.label, value: held.value };
    if (held) this.values.delete(keyId);
    throw error;
  }
}

// Inside a Docker node: `node shared-vault-client.mjs <address> <accessKeyFile> <keyring> <expectedMarker>`.
if (import.meta.url === `file://${process.argv[1]}`) {
  const [address, keyFile, keyring, marker] = process.argv.slice(2);
  const { readFileSync } = await import("node:fs");
  const client = new SharedVaultClient({ address, accessKey: readFileSync(keyFile, "utf8").trim() });
  const { label, value, keyId } = await client.resolve(keyring);
  console.log(JSON.stringify({ address, keyring, keyId, label, valueMatchesMarker: value === marker, requests: client.requests }));
}
