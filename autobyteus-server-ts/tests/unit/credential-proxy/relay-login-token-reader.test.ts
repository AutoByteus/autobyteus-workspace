/**
 * autobyteus-581 C10 / DEC-102, autobyteus-19 REQ-003: the relay node's own Codex and Grok logins, read from their files
 * (key names as on the relay node, investigation notes) per call and never written or renewed; an expired one is
 * refused. Dummy values only.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { RelayLoginTokenReader } from "../../../src/credential-proxy/provider-relay-peer/relay-login-token-reader.js";

const NOW = Date.parse("2026-11-26T12:00:00.000Z");
const jwt = (exp: number) => `h.${Buffer.from(JSON.stringify({ exp })).toString("base64url")}.s`;

let home = "";
beforeEach(() => { home = fs.mkdtempSync(path.join(os.tmpdir(), "relay-login-")); });
afterEach(() => { fs.rmSync(home, { recursive: true, force: true }); });

const reader = () => new RelayLoginTokenReader({ codexHome: () => home, grokHome: () => home, now: () => NOW });
const writeAuth = (value: unknown) => fs.writeFileSync(path.join(home, "auth.json"), JSON.stringify(value));

describe("RelayLoginTokenReader", () => {
  it("reads Codex's access token and account; refuses an expired one; missing when signed out; never writes the file", async () => {
    expect(await reader().readCodexLogin()).toEqual({ kind: "missing" });
    const token = jwt(NOW / 1000 + 3600);
    writeAuth({ auth_mode: "chatgpt", OPENAI_API_KEY: null, tokens: { id_token: "i", access_token: token, refresh_token: "r", account_id: "acct-1" }, last_refresh: "x" });
    const file = path.join(home, "auth.json");
    const before = { text: fs.readFileSync(file, "utf8"), mtimeMs: fs.statSync(file).mtimeMs };
    expect(await reader().readCodexLogin()).toEqual({ kind: "found", credential: { secret: token, accountId: "acct-1" } });
    expect({ text: fs.readFileSync(file, "utf8"), mtimeMs: fs.statSync(file).mtimeMs }).toEqual(before);
    writeAuth({ tokens: { access_token: jwt(NOW / 1000 - 1), account_id: "acct-1" } });
    expect(await reader().readCodexLogin()).toEqual({ kind: "expired" });
    // An API-key login, or one without its account, is not a ChatGPT login the relay can lend.
    writeAuth({ auth_mode: "apikey", OPENAI_API_KEY: "sk-x" });
    expect(await reader().readCodexLogin()).toEqual({ kind: "missing" });
    writeAuth({ tokens: { access_token: token } });
    expect(await reader().readCodexLogin()).toEqual({ kind: "missing" });
  });

  it("reads Codex's login from $CODEX_HOME when set", async () => {
    const previous = process.env.CODEX_HOME;
    process.env.CODEX_HOME = home;
    try {
      writeAuth({ tokens: { access_token: "opaque", account_id: "acct-2" } });
      expect(await new RelayLoginTokenReader({ now: () => NOW }).readCodexLogin())
        .toEqual({ kind: "found", credential: { secret: "opaque", accountId: "acct-2" } });
    } finally {
      if (previous === undefined) delete process.env.CODEX_HOME; else process.env.CODEX_HOME = previous;
    }
  });

  it("reads Grok's signed-in issuer key; refuses it after expires_at; leaves the file unchanged", async () => {
    writeAuth({ "https://auth.x.ai::client": { key: "grok-key", refresh_token: "r", expires_at: "2026-11-26T13:00:00Z" } });
    const before = fs.readFileSync(path.join(home, "auth.json"), "utf8");
    expect(await reader().readGrokLogin()).toEqual({ kind: "found", credential: { secret: "grok-key", accountId: null } });
    expect(fs.readFileSync(path.join(home, "auth.json"), "utf8")).toBe(before);
    writeAuth({ "https://auth.x.ai::client": { key: "grok-key", expires_at: "2026-11-26T11:00:00Z" } });
    expect(await reader().readGrokLogin()).toEqual({ kind: "expired" });
  });
});
