import { defaultAccount } from "../../../helpers/runtime-account-fixtures.js";
import { chmod, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { createClaudeAgentRuntimeStrategy } from "../../../../src/runtime-management/agent-runtimes/strategies/claude-agent-runtime-strategy.js";
import { createCodexAgentRuntimeStrategy } from "../../../../src/runtime-management/agent-runtimes/strategies/codex-agent-runtime-strategy.js";
import * as discovery from "../../../../src/runtime-management/acp/acp-discovery-handshake.js";
import { createGrokAgentRuntimeStrategy } from "../../../../src/runtime-management/agent-runtimes/strategies/grok-agent-runtime-strategy.js";
import {
  antigravityManifestUrl, createAntigravityAgentRuntimeStrategy,
} from "../../../../src/runtime-management/agent-runtimes/strategies/antigravity-agent-runtime-strategy.js";
import { createReadDeadline, DeadlineExceededError, isDeadlineExceeded, type ReadDeadline } from "../../../../src/runtime-management/read-deadline.js";

/** A failure that is the step's own time-out (the service words it "timed out"), or any other failure. */
const timedOutFailure = (error: unknown) => isDeadlineExceeded(error);
import { createAgentRuntimeStrategies } from "../../../../src/runtime-management/agent-runtimes/strategies/create-agent-runtime-strategies.js";

/**
 * Each runtime strategy against scripted fake runtime CLIs selected through the runtimes'
 * existing command overrides. Vendor HTTP sources are stubbed. No real runtime, account or network.
 */
let directory: string;
let fakeCli: string;

beforeAll(async () => {
  directory = await mkdtemp(path.join(tmpdir(), "agent-runtime-strategies-"));
  fakeCli = path.join(directory, "fake-runtime");
  await writeFile(fakeCli, `#!/usr/bin/env node
const args = process.argv.slice(2).join(' ');
const mode = process.env.FAKE_RUNTIME_MODE || '';
const out = (text) => process.stdout.write(text);
if (args === '--version') {
  if (mode === 'broken') process.exitCode = 3;
  else out(process.env.FAKE_RUNTIME_VERSION_TEXT + '\\n');
} else if (args === 'auth status --json') {
  // Claude 2.1.354 with an inherited API key answers for the key, not the sign-in: no email or organization.
  if (process.env.ANTHROPIC_API_KEY) out(JSON.stringify({ loggedIn: true, authMethod: 'api_key' }));
  else if (process.env.CLAUDE_CODE_OAUTH_TOKEN) out(JSON.stringify({ loggedIn: true, authMethod: 'oauth_token' }));
  else if (mode === 'json-in') out(JSON.stringify({ loggedIn: true, authMethod: 'claude.ai', email: 'claude@example.test', orgName: 'Lab' }));
  // Real Claude 2.1.302 signed out: the JSON on stdout and exit 1 (CR-001).
  else if (mode === 'json-out') { out(JSON.stringify({ loggedIn: false, authMethod: 'none' })); process.exitCode = 1; }
  else if (mode === 'json-no-field') out(JSON.stringify({ authMethod: 'none' }));
  else if (mode === 'text-in-exit-1') { out('Not logged in.\\n'); process.exitCode = 1; }
  else if (mode === 'text-in') out('Logged in using a subscription.\\n');
  else if (mode === 'text-other') out('Something else.\\n');
  else { process.stderr.write('auth status broke\\n'); process.exitCode = 1; }
} else if (args === '-p /usage --output-format json') {
  if (mode === 'usage-hang') setInterval(() => {}, 1000);
  else if (mode === 'usage-signed-out') { process.stderr.write('Please sign in token=abc\\n'); process.exitCode = 1; }
  else out(require('node:fs').readFileSync(process.env.FAKE_USAGE_FILE, 'utf8'));
} else if (args === 'update --check --json') {
  if (mode === 'grok-check-error') out(JSON.stringify({ latestVersion: '1.0.116', channel: 'stable', error: 'offline' }));
  else if (mode === 'grok-channel') out(JSON.stringify({ channel: process.env.FAKE_CHANNEL ?? 'stable', latestVersion: '1.0.116', updateAvailable: false }));
  else out(JSON.stringify({ currentVersion: '1.0.62', latestVersion: '1.0.63', updateAvailable: true, error: null }));
} else {
  process.exitCode = 9;
}
`, "utf8");
  await chmod(fakeCli, 0o755);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
afterAll(async () => { await rm(directory, { recursive: true, force: true }); });

const useFake = (envKey: string, mode: string, versionText = "1.2.3") => {
  vi.stubEnv(envKey, fakeCli);
  vi.stubEnv("FAKE_RUNTIME_MODE", mode);
  vi.stubEnv("FAKE_RUNTIME_VERSION_TEXT", versionText);
};

const stubFetch = (body: string, status = 200) => {
  const fetchMock = vi.fn(async () => new Response(body, { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

describe("the five strategies", () => {
  it("are Codex, Claude, Antigravity, Grok and DeepSeek Harness in page order, with routes and official install links", () => {
    const strategies = createAgentRuntimeStrategies({ codexClientManager: { beginAcquire: vi.fn() } as never });
    expect(strategies.map((strategy) => [strategy.runtimeKind, strategy.signInRoute, strategy.installInstructionsUrl, !!strategy.signInArgv]))
      .toEqual([
        [RuntimeKind.CODEX_APP_SERVER, "browser", "https://learn.chatgpt.com/docs/codex/cli", true],
        [RuntimeKind.CLAUDE_AGENT_SDK, "commandLine", "https://code.claude.com/docs/en/setup", true],
        [RuntimeKind.ANTIGRAVITY_CLI, "commandLine", "https://antigravity.google/docs/getting-started?tab=cli", true],
        [RuntimeKind.GROK_BUILD, "browser", "https://docs.x.ai/build/overview", true],
        [RuntimeKind.DEEPSEEK_HARNESS, "apiKeySetting", "https://github.com/deepseek-ai/deepseek-harness", false],
      ]);
    expect(strategies.map((strategy) => strategy.updateArgv("x"))).toEqual([
      ["x", "update"], ["x", "update"], ["x", "update"], ["x", "update"], ["npm", "install", "-g", "@deepseek-ai/dsh@latest"],
    ]);
    expect(strategies[1]!.signInArgv!("claude")).toEqual(["claude", "auth", "login"]);
    expect(strategies[2]!.signInArgv!("agy")).toEqual(["agy", "login"]);
    expect(strategies[0]!.signInArgv!("codex")).toEqual(["codex", "login"]);
    expect(strategies[3]!.signInArgv!("grok")).toEqual(["grok", "login", "--oauth"]);
  });
});

describe("installed version (fresh --version through the existing resolver)", () => {
  it("reads the version from vendor wording and reports a missing or broken command as not installed", async () => {
    useFake("GROK_BUILD_COMMAND", "", "grok 1.0.62");
    const grok = createGrokAgentRuntimeStrategy();
    expect(grok.resolveExecutable()).toBe(fakeCli);
    await expect(grok.readVersion(fakeCli)).resolves.toBe("1.0.62");

    vi.stubEnv("FAKE_RUNTIME_VERSION_TEXT", "2.1.302 (Claude Code)");
    await expect(grok.readVersion(fakeCli)).resolves.toBe("2.1.302");

    vi.stubEnv("FAKE_RUNTIME_MODE", "broken");
    await expect(grok.readVersion(fakeCli)).resolves.toBeNull();
    await expect(grok.readVersion(path.join(directory, "missing-runtime"))).resolves.toBeNull();
  });

  it("uses the Codex launch command override", () => {
    vi.stubEnv("CODEX_APP_SERVER_COMMAND", fakeCli);
    expect(createCodexAgentRuntimeStrategy({ codexClientManager: {} as never }).resolveExecutable()).toBe(fakeCli);
  });
});

describe("Codex sign-in (account/read, the rule application readiness has always used)", () => {
  const codexWith = (answer: () => Promise<unknown>) => {
    const request = vi.fn(answer);
    const release = vi.fn(async () => undefined);
    const beginAcquire = vi.fn(() => ({ acquire: async () => ({ request }), release }));
    return { strategy: createCodexAgentRuntimeStrategy({ codexClientManager: { beginAcquire } as never }), beginAcquire, request, release };
  };

  it.each([
    [{ account: { email: "code@example.test", workspaceName: "Lab" } },
      { state: "signedIn", identity: { email: "code@example.test", workspace: "Lab" } }],
    [{ account: { type: "chatgpt" }, requiresOpenaiAuth: true }, { state: "signedIn" }],
    [{ account: null, requiresOpenaiAuth: false }, { state: "notRequired" }],
    // Missing or non-boolean requiresOpenaiAuth with no account stays "no sign-in required", as before.
    [{ account: null }, { state: "notRequired" }],
    [{ account: null, requiresOpenaiAuth: "yes" }, { state: "notRequired" }],
    [{ account: null, requiresOpenaiAuth: true }, { state: "signedOut", detail: "no logged-in account." }],
  ])("maps %o", async (answer, expected) => {
    const { strategy, beginAcquire, request, release } = codexWith(async () => answer);
    await expect(strategy.readSignIn("codex", "/home/user", { account: defaultAccount })).resolves.toEqual(expected);
    expect(beginAcquire).toHaveBeenCalledExactlyOnceWith("/home/user", defaultAccount);
    expect(request).toHaveBeenCalledExactlyOnceWith("account/read", { refreshToken: false });
    expect(release).toHaveBeenCalledOnce();
  });

  it("reports a protocol failure as unknown and still releases the client", async () => {
    const { strategy, release } = codexWith(async () => { throw new Error("app-server exited"); });
    await expect(strategy.readSignIn("codex", "/w", { account: defaultAccount })).resolves.toEqual({ state: "unknown", detail: "app-server exited" });
    expect(release).toHaveBeenCalledOnce();
  });

  it("reads the newest version from the tag of the latest-release redirect (no REST quota, REQ-002)", async () => {
    const fetchMock = stubFetch("must not be fetched");
    const fetchLatestReleaseTag = vi.fn(async () => "rust-v0.164.0");
    const strategy = createCodexAgentRuntimeStrategy({ codexClientManager: { beginAcquire: vi.fn() } as never,
      githubClient: { fetchLatestReleaseTag } });
    await expect(strategy.readLatestVersion("codex")).resolves.toEqual({ version: "0.164.0", channel: null, newerChannel: null });
    expect(fetchLatestReleaseTag).toHaveBeenCalledExactlyOnceWith("openai", "codex");
    expect(fetchMock).not.toHaveBeenCalled();
    fetchLatestReleaseTag.mockResolvedValueOnce("nightly");
    await expect(strategy.readLatestVersion("codex")).rejects.toThrow("Codex release has no version.");
    fetchLatestReleaseTag.mockRejectedValueOnce(new Error("GitHub latest release request answered HTTP 503."));
    await expect(strategy.readLatestVersion("codex")).rejects.toThrow("HTTP 503");
  });
});

describe("Claude sign-in (claude auth status --json)", () => {
  it.each([
    ["json-in", { state: "signedIn", identity: { email: "claude@example.test", organization: "Lab" } }],
    // Signed out exits 1 with the JSON; describeFailure gives the empty stderr after "unavailable: " (today's text).
    ["json-out", { state: "signedOut", detail: "" }],
    ["json-no-field", { state: "signedOut", detail: "" }],
    // The plain-text fallback applies only to a successful exit.
    ["text-in-exit-1", { state: "unknown", detail: "" }],
    // Plain-text "logged in" fallback kept from application readiness.
    ["text-in", { state: "signedIn" }],
    ["text-other", { state: "unknown", detail: "" }],
    ["fail", { state: "unknown", detail: "auth status broke" }],
  ])("%s", async (mode, expected) => {
    useFake("CLAUDE_CODE_EXECUTABLE_PATH", mode, "2.1.302 (Claude Code)");
    const claude = createClaudeAgentRuntimeStrategy();
    await expect(claude.readSignIn(fakeCli, "/w", { account: defaultAccount })).resolves.toEqual(expected);
  });

  // Claude agents start without inherited API keys, so the check does too (autobyteus-923).
  it.each([
    ["an inherited API key and a sign-in: the sign-in, with its email", "json-in", "ANTHROPIC_API_KEY",
      { state: "signedIn", identity: { email: "claude@example.test", organization: "Lab" } }],
    ["an inherited API key and no sign-in: signed out", "json-out", "ANTHROPIC_API_KEY", { state: "signedOut", detail: "" }],
    ["a login token, which agents keep: signed in without an email", "json-out", "CLAUDE_CODE_OAUTH_TOKEN", { state: "signedIn" }],
  ])("%s", async (_case, mode, variable, expected) => {
    useFake("CLAUDE_CODE_EXECUTABLE_PATH", mode, "2.1.302 (Claude Code)");
    vi.stubEnv("CLAUDE_CODE_OAUTH_TOKEN", undefined);
    vi.stubEnv(variable, "synthetic-not-a-credential");
    const claude = createClaudeAgentRuntimeStrategy();
    await expect(claude.readSignIn(fakeCli, "/w", { account: defaultAccount })).resolves.toEqual(expected);
  });

  it("reads the newest version from the user's update channel (latest by default)", async () => {
    const configDir = path.join(directory, "claude-config");
    await mkdir(configDir, { recursive: true });
    vi.stubEnv("CLAUDE_CONFIG_DIR", configDir);
    const claude = createClaudeAgentRuntimeStrategy();

    let fetchMock = stubFetch("2.1.304\n");
    await expect(claude.readLatestVersion("claude")).resolves.toEqual({ version: "2.1.304", channel: null, newerChannel: null });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://downloads.claude.ai/claude-code-releases/latest");

    await writeFile(path.join(configDir, "settings.json"), JSON.stringify({ autoUpdatesChannel: "stable" }), "utf8");
    fetchMock = stubFetch("2.1.300");
    await expect(claude.readLatestVersion("claude")).resolves.toEqual({ version: "2.1.300", channel: null, newerChannel: null });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://downloads.claude.ai/claude-code-releases/stable");
  });
});

describe("Grok (grok models, grok update --check --json)", () => {
  // The account supplies the fixture state to every process, including the short ACP agent.
  const fakeGrok = async (files: Record<string, string>) => {
    const dir = await mkdtemp(path.join(directory, "grok-"));
    const executable = path.join(dir, "grok");
    await symlink(new URL("../../../fixtures/agent-runtimes-fake-cli.mjs", import.meta.url), executable);
    vi.stubEnv("GROK_BUILD_COMMAND", executable);
    for (const [file, value] of Object.entries(files)) await writeFile(path.join(dir, file), value);
    const account = {
      ...defaultAccount, runtimeKind: "grok_build",
      build: (base: NodeJS.ProcessEnv) => ({ ...base, FAKE_RUNTIME_STATE_DIR: dir }),
    };
    const lines = async (file: string) => (await readFile(path.join(dir, file), "utf8")).trim().split("\n");
    return {
      dir,
      read: (deadline?: ReadDeadline) =>
        createGrokAgentRuntimeStrategy().readSignIn(executable, dir, { account, deadline }),
      calls: async () => (await lines("cli-calls.log")).map(line => line.split(" ").slice(3).join(" ")).sort(),
      requests: () => lines("grok-acp-requests.log"),
    };
  };

  it.each([
    ["signedOut", { state: "signedOut", detail: "You are not authenticated." }],
    ["signedIn", { state: "signedIn", identity: { email: "grok@example.test" } }],
    ["error", { state: "unknown", detail: "grok models exited with 2." }],
  ])("unified Grok uses whoami for identity but models decides sign-in: %s", async (state, expected) => {
    const grok = await fakeGrok({ "grok-version": "2.0.25", "grok-account": state, "grok-account-email": "grok@example.test" });
    expect(await grok.read()).toEqual(expected);
    expect(await grok.calls()).toEqual(["--version", "models", "whoami"]);
  });

  it.each([
    ["1.0.116", "normal", "supported"],
    ["1.0.62", "normal", "unsupported"],
    ["2.0.25", "unmarked", "supported"],
    ["2.0.25", "fail", "supported"], // Even a partial [unified] answer from a failed version check is not proof.
  ])("Grok %s (%s version, %s method) reads only ACP identity, never a prompt", async (version, mode, method) => {
    const grok = await fakeGrok({
      "grok-version": version, "grok-version-mode": mode, "grok-auth-info": method, "grok-account": "signedIn",
    });
    const reading = await grok.read();
    expect(await grok.calls()).toEqual(["--version", "agent --no-leader stdio", "models"]);
    expect(await grok.requests()).toEqual(["initialize", "_x.ai/auth/info"]);
    const identity = method === "unsupported" ? undefined : { email: "grok-own@example.invalid" };
    expect(reading).toEqual({ state: "signedIn", identity });
  });

  it.each([
    [undefined, 15_000],
    [6_000, 6_000],
    [30_000, 15_000],
  ])("bounds an unanswered Grok identity request (caller budget %s ms)", async (budget, limit) => {
    const grok = await fakeGrok({ "grok-account": "signedIn" });
    const request = vi.spyOn(discovery, "runAcpExtensionRequest").mockRejectedValue(new Error("offline"));
    const clock = vi.spyOn(Date, "now").mockReturnValue(100_000);
    try {
      expect(await grok.read(budget === undefined ? undefined : createReadDeadline(budget))).toEqual({ state: "signedIn" });
      expect(request.mock.calls[0]?.[2]?.deadline?.endsAt).toBe(100_000 + limit);
    } finally {
      clock.mockRestore();
      request.mockRestore();
    }
  });

  it("a sign-in or version command under a passed deadline does not start", async () => {
    const grok = await fakeGrok({ "grok-account": "signedIn" });
    vi.stubEnv("FAKE_RUNTIME_STATE_DIR", grok.dir); // The standalone version check takes no account.
    const strategy = createGrokAgentRuntimeStrategy();
    const deadline = createReadDeadline(0);
    await expect(grok.read(deadline)).resolves.toMatchObject({ state: "unknown" });
    await expect(strategy.readVersion(strategy.resolveExecutable(), { deadline })).resolves.toBeNull();
    await expect(grok.calls()).rejects.toMatchObject({ code: "ENOENT" }); // No process wrote a call log.
  });

  it("reports stable and the newer unified version without changing the Grok update", async () => {
    useFake("GROK_BUILD_COMMAND", "grok-channel");
    const fetch = stubFetch("2.0.25\n");
    const grok = createGrokAgentRuntimeStrategy();
    await expect(grok.readLatestVersion(fakeCli)).resolves.toEqual({
      version: "1.0.116", channel: "stable",
      newerChannel: {
        channel: "unified", version: "2.0.25", switchArgv: [fakeCli, "update", "--channel", "unified"],
      },
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("https://x.ai/cli/unified/latest", {
      headers: { "User-Agent": "AutoByteus" }, signal: expect.any(AbortSignal),
    });
    expect(grok.updateArgv("grok")).toEqual(["grok", "update"]);
  });

  it("also checks unified on alpha and compares with the channel latest, not the installed version", async () => {
    useFake("GROK_BUILD_COMMAND", "grok-channel");
    vi.stubEnv("FAKE_CHANNEL", " alpha ");
    stubFetch("2.0.0-rc.1");
    const grok = createGrokAgentRuntimeStrategy();
    await expect(grok.readLatestVersion(fakeCli)).resolves.toMatchObject({
      channel: "alpha", newerChannel: { version: "2.0.0-rc.1" },
    });
    for (const version of ["1.0.116", "1.0.115"]) {
      stubFetch(version);
      await expect(grok.readLatestVersion(fakeCli)).resolves.toEqual({ version: "1.0.116", channel: "alpha", newerChannel: null });
    }
  });

  it.each(["unified", "preview", " "])("does not fetch for channel %j", async (channel) => {
    useFake("GROK_BUILD_COMMAND", "grok-channel");
    vi.stubEnv("FAKE_CHANNEL", channel);
    const fetch = stubFetch("3.0.0");
    await expect(createGrokAgentRuntimeStrategy().readLatestVersion(fakeCli)).resolves.toEqual({
      version: "1.0.116", channel: channel.trim() || null, newerChannel: null,
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each(["http", "timeout", "invalid"])("keeps the own channel when unified fails: %s", async (failure) => {
    useFake("GROK_BUILD_COMMAND", "grok-channel");
    const fetch = failure === "http" ? stubFetch("2.0.25", 503) : stubFetch("no version");
    if (failure === "timeout") fetch.mockRejectedValueOnce(new DOMException("timed out", "TimeoutError"));
    await expect(createGrokAgentRuntimeStrategy().readLatestVersion(fakeCli)).resolves.toEqual({
      version: "1.0.116", channel: "stable", newerChannel: null,
    });
    expect(fetch).toHaveBeenCalledOnce();
  });

  it("reads the newest version from Grok's own check, and fails when it reports an error", async () => {
    useFake("GROK_BUILD_COMMAND", "");
    const grok = createGrokAgentRuntimeStrategy();
    const fetch = stubFetch("3.0.0");
    await expect(grok.readLatestVersion(fakeCli)).resolves.toEqual({ version: "1.0.63", channel: null, newerChannel: null });
    vi.stubEnv("FAKE_RUNTIME_MODE", "grok-check-error");
    await expect(grok.readLatestVersion(fakeCli)).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("Antigravity", () => {
  it("maps the OS and CPU to the updater manifest agy reads", () => {
    const base = "https://antigravity-cli-auto-updater-974169037036.us-central1.run.app/manifests";
    expect(antigravityManifestUrl("darwin", "arm64")).toBe(`${base}/darwin_arm64.json`);
    expect(antigravityManifestUrl("linux", "x64")).toBe(`${base}/linux_amd64.json`);
    expect(antigravityManifestUrl("win32", "x64")).toBe(`${base}/windows_amd64.json`);
    expect(antigravityManifestUrl("freebsd", "x64")).toBeNull();
    expect(antigravityManifestUrl("darwin", "ia32")).toBeNull();
  });

  it("classifies sign-in from model discovery and reads the manifest version", async () => {
    const agy = path.join(directory, "agy-fake");
    await writeFile(agy, `#!/usr/bin/env node
const arg = process.argv[2];
if (arg === '--help') process.stdout.write('--agent --new-project --add-dir --conversation --input-format --output-format --dangerously-skip-permissions\\n');
else if (arg === 'login') process.stdout.write('Signed in as agy@example.test');
else if (arg === 'models') {
  if (process.env.FAKE_RUNTIME_MODE === 'signed-out') { process.stderr.write('Error: Please sign in to view available models.\\n'); process.exitCode = 1; }
  else if (process.env.FAKE_RUNTIME_MODE === 'network') { process.stderr.write('Error: dial tcp: connection refused\\n'); process.exitCode = 1; }
  else process.stdout.write('gemini-test\\tGemini Test\\n');
}
`, "utf8");
    await chmod(agy, 0o755);
    vi.stubEnv("ANTIGRAVITY_CLI_COMMAND", agy);
    vi.resetModules();
    const { createAntigravityAgentRuntimeStrategy } = await import(
      "../../../../src/runtime-management/agent-runtimes/strategies/antigravity-agent-runtime-strategy.js"
    );
    const strategy = createAntigravityAgentRuntimeStrategy();
    expect(strategy.resolveExecutable()).toBe(agy);

    vi.stubEnv("FAKE_RUNTIME_MODE", "signed-in");
    await expect(strategy.readSignIn(agy, "/w", { account: defaultAccount })).resolves.toEqual({ state: "signedIn", identity: { email: "agy@example.test" } });
    vi.stubEnv("FAKE_RUNTIME_MODE", "signed-out");
    await expect(strategy.readSignIn(agy, "/w", { account: defaultAccount })).resolves.toMatchObject({ state: "signedOut" });
    vi.stubEnv("FAKE_RUNTIME_MODE", "network");
    await expect(strategy.readSignIn(agy, "/w", { account: defaultAccount })).resolves.toMatchObject({ state: "unknown" });

    const fetchMock = stubFetch(JSON.stringify({ version: "1.4.3", url: "https://example.invalid/cli.tar.gz" }));
    if (antigravityManifestUrl(process.platform, process.arch)) {
      await expect(strategy.readLatestVersion(agy)).resolves.toEqual({ version: "1.4.3", channel: null, newerChannel: null });
      expect(fetchMock).toHaveBeenCalledOnce();
    }
  });
});

const USAGE_FIXTURES = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../../fixtures/usage-limits");
const usageFixture = async (name: string) =>
  JSON.parse(await (await import("node:fs/promises")).readFile(path.join(USAGE_FIXTURES, name), "utf8")) as unknown;

describe("usage limits (readUsageLimits, 0 tokens, within the step deadline)", () => {
  it("Codex: account/rateLimits/read on the home-folder app-server, lease released", async () => {
    const answer = await usageFixture("codex-rate-limits-exhausted.json");
    const request = vi.fn(async () => answer);
    const release = vi.fn(async () => undefined);
    const beginAcquire = vi.fn(() => ({ acquire: async () => ({ request }), release }));
    const codex = createCodexAgentRuntimeStrategy({ codexClientManager: { beginAcquire } as never });
    await expect(codex.readUsageLimits("codex", "/home/user", { account: defaultAccount, deadline: createReadDeadline(5_000) })).resolves.toMatchObject({
      state: "read", limits: [{ name: "Weekly", remainingPercent: 0, exhausted: true }],
    });
    expect(beginAcquire).toHaveBeenCalledExactlyOnceWith("/home/user", defaultAccount);
    expect(request).toHaveBeenCalledExactlyOnceWith("account/rateLimits/read", {});
    expect(release).toHaveBeenCalledOnce();
  });

  it("Codex: a request that never answers ends at the deadline and releases the lease (AR-002)", async () => {
    const release = vi.fn(async () => undefined);
    const request = vi.fn(() => new Promise(() => undefined));
    const beginAcquire = vi.fn(() => ({ acquire: async () => ({ request }), release }));
    const codex = createCodexAgentRuntimeStrategy({ codexClientManager: { beginAcquire } as never });
    const startedAt = Date.now();
    await expect(codex.readUsageLimits("codex", "/home/user", { account: defaultAccount, deadline: createReadDeadline(150) }))
      .rejects.toBeInstanceOf(DeadlineExceededError);
    await expect(codex.readSignIn("codex", "/home/user", { account: defaultAccount, deadline: createReadDeadline(150) }))
      .resolves.toMatchObject({ state: "unknown" });
    expect(Date.now() - startedAt).toBeLessThan(2_000);
    expect(release).toHaveBeenCalledTimes(2);
  });

  it("Claude: the SDK usage answer through the client; a failure reaches the caller, which words it (SR-007)", async () => {
    const answer = await usageFixture("claude-get-usage.json");
    const readUsage = vi.fn(async () => answer);
    const deadline = createReadDeadline(5_000);
    await expect(createClaudeAgentRuntimeStrategy({ claudeSdkClient: { readUsage } }).readUsageLimits("claude", "/w", { account: defaultAccount, deadline }))
      .resolves.toMatchObject({ state: "read", limits: [{ name: "5-hour", remainingPercent: 13 }, { name: "Weekly" }, { name: "Weekly · Fable" }] });
    expect(readUsage).toHaveBeenCalledExactlyOnceWith({ deadline, account: defaultAccount });
    const failing = createClaudeAgentRuntimeStrategy({ claudeSdkClient: { readUsage: async () => { throw new Error("CLAUDE_RUNTIME_API_KEY_UNAVAILABLE sk-ant"); } } });
    await expect(failing.readUsageLimits("claude", "/w", { account: defaultAccount, deadline })).rejects.toThrow("CLAUDE_RUNTIME_API_KEY_UNAVAILABLE");
  });

  it("Antigravity: agy -p /usage --output-format json; a failed command throws, a hanging one throws the step's time-out", async () => {
    vi.stubEnv("FAKE_USAGE_FILE", path.join(USAGE_FIXTURES, "antigravity-usage.json"));
    vi.stubEnv("FAKE_RUNTIME_MODE", "");
    const agy = createAntigravityAgentRuntimeStrategy();
    await expect(agy.readUsageLimits(fakeCli, "/w", { account: defaultAccount, deadline: createReadDeadline(10_000) })).resolves.toMatchObject({
      state: "read", limits: [{ name: "Gemini Models · weekly" }, { name: "Gemini Models · 5-hour" },
        { name: "Claude and GPT models · weekly", exhausted: true }, { name: "Gemini 4 Argon · weekly" }],
    });
    vi.stubEnv("FAKE_RUNTIME_MODE", "usage-signed-out");
    const failed = await agy.readUsageLimits(fakeCli, "/w", { account: defaultAccount, deadline: createReadDeadline(10_000) }).catch((error: unknown) => error);
    expect(failed).toBeInstanceOf(Error);
    expect(timedOutFailure(failed)).toBe(false);
    vi.stubEnv("FAKE_RUNTIME_MODE", "usage-hang");
    const startedAt = Date.now();
    await expect(agy.readUsageLimits(fakeCli, "/w", { account: defaultAccount, deadline: createReadDeadline(300) }))
      .rejects.toBeInstanceOf(DeadlineExceededError);
    expect(Date.now() - startedAt).toBeLessThan(3_000);
  });

  it("a step stopped by its own deadline is 'timed out' even when the wall clock still shows 1 ms left (CR-002)", async () => {
    vi.stubEnv("FAKE_RUNTIME_MODE", "usage-hang");
    const deadline = createReadDeadline(200);
    const realNow = Date.now.bind(Date);
    // Timers run on the monotonic clock; Date.now() can lag the deadline by a millisecond when the kill fires (API-03b).
    const clock = vi.spyOn(Date, "now").mockImplementation(() => Math.min(realNow(), deadline.endsAt - 1));
    try {
      // The error itself says "the step's deadline", whatever the clock reads afterwards.
      await expect(createAntigravityAgentRuntimeStrategy().readUsageLimits(fakeCli, "/w", { account: defaultAccount, deadline }))
        .rejects.toBeInstanceOf(DeadlineExceededError);
    } finally {
      clock.mockRestore();
    }
  });

});
