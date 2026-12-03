/**
 * autobyteus-710: the app changes only the target server's entry in `mcps.json`. Every byte outside it stays as it was
 * (other top-level keys, other entries, indentation, line endings, `1.0`), and an updated entry keeps the keys the app
 * does not know. Synthetic files only.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { secretId } from "autobyteus-ts/secrets/vault/secret-id.js";
import { StdioMcpServerConfig, StreamableHttpMcpServerConfig } from "autobyteus-ts/tools/mcp/types.js";

const appData = vi.hoisted(() => ({ dir: "" }));
vi.mock("../../../src/config/app-config-provider.js", () => ({
  appConfigProvider: { config: { getAppDataDir: () => appData.dir, getMemoryDir: () => path.join(appData.dir, "memory") } },
}));

import { FileMcpServerConfigProvider } from "../../../src/mcp-server-management/providers/file-provider.js";

const CRLF = "\r\n";
const NOTES = '"myNotes": {"owner": "test", "ratio": 1.0}';
const ALPHA_VALUE = ['{', '            "command": "node",', '            "args": ["alpha.js"],', '            "cwd": "/work/alpha",',
  '            "env": {"API_KEY": "plain-dummy"},', '            "x-note": "keep me"', '        }'].join(CRLF);
const BETA = '"beta": {"command": "node", "args": ["beta.js"], "x-note": "beta note"}';
const GAMMA_VALUE = ['{', '            "url": "http://127.0.0.1:9/mcp",', '            "transport_type": "streamable_http",',
  '            "x-weight": 1.0', '        }'].join(CRLF);
const FIXTURE = ['{', `    ${NOTES},`, '    "mcpServers": {', `        "alpha": ${ALPHA_VALUE},`, `        ${BETA},`,
  `        "gamma": ${GAMMA_VALUE}`, '    }', '}', ''].join(CRLF);

const filePath = () => path.join(appData.dir, "mcps.json");
const readText = () => fs.readFile(filePath(), "utf8");
const readJson = async () => JSON.parse(await readText()) as { mcpServers: Record<string, Record<string, unknown>> } & Record<string, unknown>;
const provider = () => new FileMcpServerConfigProvider();
/** The text before and after one span of the fixture: what must stay byte for byte. */
const around = (text: string, span: string) => ({ before: text.slice(0, text.indexOf(span)), after: text.slice(text.indexOf(span) + span.length) });
const onlyCrlf = (text: string) => !/(^|[^\r])\n/.test(text);

const alphaConfig = (overrides: Record<string, unknown> = {}) => new StdioMcpServerConfig({ server_id: "alpha", command: "node", args: ["alpha.js"],
  cwd: "/work/alpha", env: { API_KEY: "plain-dummy" }, ...overrides } as never);

describe("FileMcpServerConfigProvider keeps everything outside the target entry (autobyteus-710)", () => {
  beforeEach(async () => {
    appData.dir = await fs.mkdtemp(path.join(os.tmpdir(), "mcps-preserve-"));
    await fs.writeFile(filePath(), FIXTURE);
    JSON.parse(FIXTURE);
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    await fs.rm(appData.dir, { recursive: true, force: true });
  });

  it("create adds the entry after the last one, in the file's layout; every existing byte stays", async () => {
    await provider().create(new StdioMcpServerConfig({ server_id: "delta", command: "node", args: ["delta.js"] }));
    const text = await readText();
    const end = FIXTURE.indexOf(GAMMA_VALUE) + GAMMA_VALUE.length;
    expect(text.slice(0, end)).toBe(FIXTURE.slice(0, end));
    expect(text.endsWith(FIXTURE.slice(end))).toBe(true);
    expect(text.slice(end, text.length - FIXTURE.slice(end).length)).toBe(
      [",", '        "delta": {', '            "command": "node",', '            "args": [', '                "delta.js"', '            ]', "        }"].join(CRLF));
    expect(onlyCrlf(text)).toBe(true);
  });

  it("update changes only that entry: known keys set or removed, unknown keys kept; the rest byte for byte", async () => {
    await provider().update(alphaConfig({ args: ["alpha.js", "--verbose"] }));
    const text = await readText();
    const { before, after } = around(FIXTURE, ALPHA_VALUE);
    expect(text.startsWith(before)).toBe(true);
    expect(text.endsWith(after)).toBe(true);
    expect((await readJson()).mcpServers.alpha).toEqual({ command: "node", args: ["alpha.js", "--verbose"], cwd: "/work/alpha",
      env: { API_KEY: "plain-dummy" }, "x-note": "keep me" });
    expect(onlyCrlf(text)).toBe(true);
  });

  it("update clears cwd, switches transport with transport_type present, disables and enables (AC-002)", async () => {
    await provider().update(alphaConfig({ cwd: undefined }));
    expect((await readJson()).mcpServers.alpha).toEqual({ command: "node", args: ["alpha.js"], env: { API_KEY: "plain-dummy" }, "x-note": "keep me" });

    await provider().update(new StdioMcpServerConfig({ server_id: "gamma", command: "node", args: ["gamma.js"] }));
    expect((await readJson()).mcpServers.gamma).toEqual({ transport_type: "stdio", "x-weight": 1, command: "node", args: ["gamma.js"] });
    await provider().update(new StreamableHttpMcpServerConfig({ server_id: "gamma", url: "http://127.0.0.1:9/mcp" }));
    expect((await readJson()).mcpServers.gamma).toEqual({ transport_type: "streamable_http", "x-weight": 1, url: "http://127.0.0.1:9/mcp" });

    await provider().update(alphaConfig({ cwd: undefined, enabled: false }));
    expect((await readJson()).mcpServers.alpha).toMatchObject({ enabled: false, "x-note": "keep me" });
    await provider().update(alphaConfig({ cwd: undefined, enabled: true }));
    expect((await readJson()).mcpServers.alpha).not.toHaveProperty("enabled");
    const { before, after } = around(FIXTURE, BETA);
    expect((await readText()).includes(BETA)).toBe(true);
    expect((await readText()).startsWith(before.slice(0, FIXTURE.indexOf(ALPHA_VALUE)))).toBe(true);
    expect((await readText()).includes(`${NOTES},`)).toBe(true);
    expect(after.length).toBeGreaterThan(0);
  });

  it("an update of a compact entry keeps it on one line", async () => {
    await provider().update(new StdioMcpServerConfig({ server_id: "beta", command: "node", args: ["beta.js", "--v"] }));
    const text = await readText();
    expect(text).toContain('"beta": {"command":"node","args":["beta.js","--v"],"x-note":"beta note"}');
    const { before, after } = around(FIXTURE, BETA);
    expect(text.startsWith(before)).toBe(true);
    expect(text.endsWith(after)).toBe(true);
  });

  it("delete removes the member with its separator; the rest byte for byte", async () => {
    expect(await provider().deleteByServerId("beta")).toBe(true);
    expect(await readText()).toBe(FIXTURE.replace(`,${CRLF}        ${BETA}`, ""));
    expect(await provider().deleteByServerId("nobody")).toBe(false);
  });

  it("the move to the vault changes only the moved entry and keeps its unknown keys", async () => {
    const reference = { vaultSecretId: secretId("mcp.00000000-0000-4000-8000-00000000000a") };
    await provider().replaceWithReferences([{ serverId: "alpha", field: "env:API_KEY" as never, reference }]);
    const text = await readText();
    const { before, after } = around(FIXTURE, ALPHA_VALUE);
    expect(text.startsWith(before)).toBe(true);
    expect(text.endsWith(after)).toBe(true);
    expect((await readJson()).mcpServers.alpha).toEqual({ command: "node", args: ["alpha.js"], cwd: "/work/alpha", env: { API_KEY: reference }, "x-note": "keep me" });
  });

  it("an update that changes nothing writes nothing (AC-003)", async () => {
    const inode = (await fs.stat(filePath())).ino;
    await provider().update(alphaConfig());
    expect(await readText()).toBe(FIXTURE);
    expect((await fs.stat(filePath())).ino).toBe(inode);
  });

  it("a missing file is created as before; a missing mcpServers is added without changing the existing bytes (AC-003)", async () => {
    await fs.rm(filePath());
    await provider().create(new StdioMcpServerConfig({ server_id: "first", command: "node" }));
    expect(await readText()).toBe(`${JSON.stringify({ mcpServers: { first: { command: "node" } } }, null, 2)}\n`);

    const noServers = `{${CRLF}    "myNotes": 1.0${CRLF}}${CRLF}`;
    await fs.writeFile(filePath(), noServers);
    await provider().create(new StdioMcpServerConfig({ server_id: "first", command: "node" }));
    const text = await readText();
    expect(text.startsWith(`{${CRLF}    "myNotes": 1.0`)).toBe(true);
    expect(text.endsWith(`${CRLF}}${CRLF}`)).toBe(true);
    expect(JSON.parse(text)).toEqual({ myNotes: 1, mcpServers: { first: { command: "node" } } });
  });

  it("a file that is not JSON, or has the server or mcpServers twice, is not changed and the write fails with the reason (AC-003)", async () => {
    await fs.writeFile(filePath(), `{ "mcpServers": { "alpha": { "command": "node" } }`);
    await expect(provider().create(new StdioMcpServerConfig({ server_id: "x", command: "node" }))).rejects.toThrow(/cannot be read as JSON/);
    expect(await readText()).toBe(`{ "mcpServers": { "alpha": { "command": "node" } }`);

    const twice = `{ "mcpServers": { "alpha": { "command": "a" }, "alpha": { "command": "b" } } }`;
    await fs.writeFile(filePath(), twice);
    await expect(provider().update(new StdioMcpServerConfig({ server_id: "alpha", command: "c" }))).rejects.toThrow(/appears 2 times/);
    await expect(provider().deleteByServerId("alpha")).rejects.toThrow(/appears 2 times/);
    expect(await readText()).toBe(twice);

    const serversTwice = `{ "mcpServers": {}, "mcpServers": { "alpha": { "command": "a" } } }`;
    await fs.writeFile(filePath(), serversTwice);
    await expect(provider().create(new StdioMcpServerConfig({ server_id: "x", command: "node" }))).rejects.toThrow(/appears 2 times/);
    expect(await readText()).toBe(serversTwice);
  });

  it("a tab-indented file keeps its tabs and LF line endings", async () => {
    const tabs = `{\n\t"mcpServers": {\n\t\t"one": {\n\t\t\t"command": "node"\n\t\t}\n\t}\n}\n`;
    await fs.writeFile(filePath(), tabs);
    await provider().create(new StdioMcpServerConfig({ server_id: "two", command: "node" }));
    expect(await readText()).toBe(`{\n\t"mcpServers": {\n\t\t"one": {\n\t\t\t"command": "node"\n\t\t},\n\t\t"two": {\n\t\t\t"command": "node"\n\t\t}\n\t}\n}\n`);
  });
});
