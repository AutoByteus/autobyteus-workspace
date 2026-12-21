import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import { expect, it, vi } from "vitest";
import { startLiveClaudeProvider } from "../../../../../test-support/test-vault/live-claude-provider.mjs";
import { buildClaudeSignInSpawnEnvironment } from "../../../../src/runtime-management/claude/client/claude-sdk-spawn-environment.js";

it("gives a test-owned Claude only a pass, and streams allowed calls with the test vault key", async () => {
  const home = await mkdtemp(join(tmpdir(), "live-claude-provider-"));
  const getKey = vi.fn(async () => SecretValue.fromString("synthetic-vault-key"));
  const provider = await startLiveClaudeProvider({ home, configDir: join(home, ".claude"), getKey });
  const cli = buildClaudeSignInSpawnEnvironment(provider.env);
  const localFetch = globalThis.fetch;
  const upstream = vi.fn(async (_url: string, _init: RequestInit) =>
    new Response("data: reply\n\n", { headers: { "content-type": "text/event-stream" } }));
  vi.stubGlobal("fetch", upstream);
  const send = (path: string, method: string, pass = cli.ANTHROPIC_AUTH_TOKEN) =>
    localFetch(cli.ANTHROPIC_BASE_URL + path, {
      method, body: method === "POST" ? "{}" : undefined,
      headers: { authorization: "Bearer " + pass, "x-api-key": "ignored", "anthropic-version": "2023-06-01" },
    });

  try {
    expect(JSON.stringify(cli)).not.toContain("synthetic-vault-key");
    expect(cli.ANTHROPIC_BASE_URL).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
    expect(cli.ANTHROPIC_AUTH_TOKEN).toBeTruthy();
    expect((await send("/v1/messages", "POST", "wrong")).status).toBe(401);
    expect((await send("/v1/models", "POST")).status).toBe(404);
    expect((await send("/v1/messages/other", "POST")).status).toBe(404);
    expect(getKey).not.toHaveBeenCalled();
    for (const [path, method] of [
      ["/v1/messages?beta=true", "POST"], ["/v1/messages/count_tokens", "POST"], ["/v1/models", "GET"],
    ] as const) {
      const response = await send(path, method);
      expect(response.headers.get("content-type")).toBe("text/event-stream");
      expect(await response.text()).toBe("data: reply\n\n");
      const [url, init] = upstream.mock.calls.at(-1)!;
      expect(url).toBe("https://api.anthropic.com" + path);
      expect(init).toMatchObject({ method, redirect: "error" });
      const headers = new Headers(init.headers);
      expect(headers.get("authorization")).toBeNull();
      expect(headers.get("x-api-key")).toBe("synthetic-vault-key");
      expect(headers.get("anthropic-version")).toBe("2023-06-01");
    }
    getKey.mockRejectedValueOnce(new Error("synthetic-private-diagnostic"));
    const failed = await send("/v1/models", "GET");
    expect(failed.status).toBe(502);
    expect(await failed.text()).toBe("");
    expect(upstream).toHaveBeenCalledTimes(3);
    expect(await readdir(home)).toEqual([]);
  } finally {
    vi.unstubAllGlobals();
    await provider.stop();
    await rm(home, { recursive: true, force: true });
  }
});
