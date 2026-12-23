import fs from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { createOutsideRequestGuard, isLiveRun } from "../../helpers/outside-request-guard.js";

const setup = () => {
  const realFetch = vi.fn<typeof fetch>(async () => new Response("real"));
  const requests = createOutsideRequestGuard();
  return { realFetch, requests, guarded: requests.guard(realFetch) };
};

describe("the outside request guard of the E2E tests (autobyteus-151)", () => {
  it.each(["http://127.0.0.1:8000/graphql", "http://localhost:1/", "http://[::1]:2/x", "data:text/plain,local"])(
    "passes %s on to the real fetch", async (url) => {
      const { realFetch, requests, guarded } = setup();
      const init = { method: "POST" };
      expect(await (await guarded(url, init)).text()).toBe("real");
      expect(realFetch).toHaveBeenCalledExactlyOnceWith(url, init);
      expect(requests.assertNothingRefused).not.toThrow();
    });

  it.each([
    ["a string", "https://registry.npmjs.org/@openai/codex?key=secret", undefined],
    ["a URL", new URL("https://registry.npmjs.org/@openai/codex?key=secret"), undefined],
    ["a Request", new Request("https://registry.npmjs.org/@openai/codex?key=secret"), undefined],
  ])("refuses another host given as %s, names it, and fails the file at its end even when the request's error was caught", async (_kind, input, init) => {
    const { realFetch, requests, guarded } = setup();
    const error = await guarded(input, init).catch((caught: unknown) => caught as Error);
    expect(error).toBeInstanceOf(TypeError);
    expect(String(error)).toContain("does not answer registry.npmjs.org (GET https://registry.npmjs.org/@openai/codex)");
    expect(requests.assertNothingRefused).toThrow("GET https://registry.npmjs.org/@openai/codex");
    expect(String(error)).not.toContain("secret");
    expect(realFetch).not.toHaveBeenCalled();
  });

  it("lets a suite name a host it reaches on purpose", async () => {
    const { requests, guarded } = setup();
    requests.allow("lvh.me");
    await guarded("http://lvh.me:8000/");
    await expect(guarded("http://other.lvh.me/")).rejects.toThrow("other.lvh.me");
  });

  it.each([
    [{}, false],
    [{ RUN_CODEX_E2E: "" }, false],
    [{ RUN_CODEX_E2E: "0" }, false],
    [{ RUN_AGY_FAILURE_E2E: "1" }, false],
    [{ RUN_CLAUDE_RESTORE_LOOPBACK: "1" }, false],
    [{ RUN_CODEX_PROVIDER_RESTORE: "loopback" }, false],
    [{ RUN_CODEX_PROVIDER_RESTORE: "sign-in" }, true],
    [{ RUN_AGY_FAILURE_E2E: "1", RUN_GITHUB_PROXY_E2E: "1" }, true],
    [{ RUN_CODEX_E2E: "1" }, true],
    [{ SEARCH_MEMORY_LIVE_E2E: "claude" }, true],
  ])("with %o the run is live: %s", (environment, live) => {
    expect(isLiveRun(environment)).toBe(live);
  });
});

it("a test process never sees an AutoByteus image, whatever computer runs it", () => {
  expect(fs.existsSync("/opt/autobyteus/system-level")).toBe(false);
  expect(fs.existsSync(import.meta.filename)).toBe(true);
});
