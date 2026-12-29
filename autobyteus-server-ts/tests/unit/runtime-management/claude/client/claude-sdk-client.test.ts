import { defaultAccount } from "../../../../helpers/runtime-account-fixtures.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClaudeSdkClient, type ClaudeSdkCanUseTool } from "../../../../../src/runtime-management/claude/client/claude-sdk-client.js";
import { ClaudeSdkInputChannel } from "../../../../../src/runtime-management/claude/client/claude-sdk-streaming-session.js";
import {
  buildClaudeSignInSpawnEnvironment,
} from "../../../../../src/runtime-management/claude/client/claude-sdk-spawn-environment.js";

const createMockQuery = () => {
  const query = {
    async *[Symbol.asyncIterator]() {
      yield { type: "result", result: "done", session_id: "session-1" };
    },
    interrupt: vi.fn(async () => undefined),
    close: vi.fn(() => undefined),
    initializationResult: vi.fn(async () => ({})),
  };
  return query;
};

const EXPECTED_ENABLED_BUILT_IN_TOOLS = [
  "Bash",
  "Read",
  "Edit",
  "Write",
  "Glob",
  "Grep",
  "NotebookEdit",
  "WebFetch",
  "WebSearch",
  "Skill",
  // autobyteus-622: Claude's Monitor and its TaskStop.
  "Monitor",
  "TaskStop",
];
const EXPECTED_DISALLOWED_BUILT_IN_TOOLS = [
  "AskUserQuestion",
  "Agent",
  "Task",
  "Workflow",
  "SendMessage",
  "ListAgents",
];

const RESERVED_SESSION_ID = "11111111-1111-4111-8111-111111111111";
const createSessionBinding = () => ({
  kind: "create" as const,
  sessionId: RESERVED_SESSION_ID,
});
const baseOptions = () => ({
  account: defaultAccount,
  systemPrompt: "",
  sessionBinding: createSessionBinding(),
  model: "haiku",
  workingDirectory: "/tmp",
});

describe("ClaudeSdkClient", () => {
  it("resolves the selected value only from the open session's supported-model metadata and fails closed", async () => {
    const supportedModels = vi.fn(async () => [
      { value: "opus[1m]", resolvedModel: "claude-opus-5-5[1m]" },
      { value: "default", resolvedModel: "claude-sonnet-5" },
    ]);
    const client = new ClaudeSdkClient();
    client.setCachedModuleForTesting({ query: vi.fn(() => ({ ...createMockQuery(), supportedModels })) });
    const session = await client.beginStreamingSession({ resolveOptions: () => ({ ...baseOptions() }) }).open();
    expect(await session.resolveSelectedModel("opus[1m]")).toEqual({
      resolvedRawModelId: "claude-opus-5-5[1m]", resolution: "resolved",
    });
    expect(await session.resolveSelectedModel("absent")).toEqual({ resolvedRawModelId: null, resolution: "missing" });
    expect(supportedModels).toHaveBeenCalledTimes(2);
    client.setCachedModuleForTesting({ query: vi.fn(() => ({ ...createMockQuery(), supportedModels: async () => [
      { value: "opus[1m]", resolvedModel: "a" }, { value: "opus[1m]", resolvedModel: "b" },
    ] })) });
    const ambiguous = await client.beginStreamingSession({ resolveOptions: () => ({ ...baseOptions() }) }).open();
    expect(await ambiguous.resolveSelectedModel("opus[1m]")).toEqual({ resolvedRawModelId: null, resolution: "ambiguous" });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const stubProcessEnvironment = (values: Record<string, string>): void => {
    for (const [key, value] of Object.entries(values)) vi.stubEnv(key, value);
  };
  /** The defaults AutoByteus adds to every Claude Code child environment (autobyteus-273, autobyteus-483). */
  const CHILD_DEFAULTS = { ENABLE_PROMPT_CACHING_1H: "1", BASH_DEFAULT_TIMEOUT_MS: "7200000", BASH_MAX_TIMEOUT_MS: "7200000" };

  it("keeps the CLI sign-in and drops inherited API keys without a relay", async () => {
    const query = vi.fn(() => createMockQuery());
    const client = new ClaudeSdkClient();
    client.setCachedModuleForTesting({ query });
    stubProcessEnvironment({ ANTHROPIC_API_KEY: "synthetic-inherited", CALLER_ADDITION: "preserved" });
    await client.beginStreamingSession({ resolveOptions: baseOptions }).open();
    const call = query.mock.calls[0]?.[0] as { options: { env: Record<string, string> } };
    expect(call.options.env).not.toHaveProperty("ANTHROPIC_API_KEY");
    expect(call.options.env).toMatchObject({ CALLER_ADDITION: "preserved", ...CHILD_DEFAULTS });
  });

  it("adds the run's integration variables to the run session's CLI spawn only", async () => {
    const queryFn = vi.fn(() => createMockQuery());
    const client = new ClaudeSdkClient();
    client.setCachedModuleForTesting({ query: queryFn });
    stubProcessEnvironment({ HOME: "/synthetic/home" });
    const extraEnvironment = { AUTOBYTEUS_GITHUB_API_URL: "http://127.0.0.1:5555/r/rp_test-dummy/github/api", GIT_TERMINAL_PROMPT: "0" };

    await client.beginStreamingSession({ resolveOptions: () => ({ ...baseOptions(), extraEnvironment }) }).open();

    const call = queryFn.mock.calls[0]?.[0] as { options: Record<string, unknown> & { env: Record<string, string> } };
    expect(call.options.env).toEqual({ ...process.env, ...CHILD_DEFAULTS, ...extraEnvironment });
    expect(call.options).not.toHaveProperty("extraEnvironment");
    expect(process.env.AUTOBYTEUS_GITHUB_API_URL).toBeUndefined();
  });

  it("keeps CLI background tasks on and gives every launch the 2-hour shell time limits (autobyteus-483, AC-004)", async () => {
    vi.stubEnv("CLAUDE_CODE_DISABLE_BACKGROUND_TASKS", undefined);
    vi.stubEnv("BASH_MAX_TIMEOUT_MS", undefined);
    vi.stubEnv("BASH_DEFAULT_TIMEOUT_MS", undefined);
    const queryFn = vi.fn(() => createMockQuery());
    const client = new ClaudeSdkClient();
    client.setCachedModuleForTesting({ query: queryFn });
    stubProcessEnvironment({ HOME: "/synthetic/home" });

    await client.beginStreamingSession({ resolveOptions: () => ({ ...baseOptions() }) }).open();
    await client.beginStreamingSession({ resolveOptions: () => ({ ...baseOptions() }) }).open();

    for (const call of queryFn.mock.calls) {
      const spawnEnv = (call[0] as { options: { env: Record<string, string | undefined> } }).options.env;
      expect(spawnEnv).not.toHaveProperty("CLAUDE_CODE_DISABLE_BACKGROUND_TASKS");
      expect(spawnEnv).toMatchObject({ BASH_DEFAULT_TIMEOUT_MS: "7200000", BASH_MAX_TIMEOUT_MS: "7200000" });
    }
    expect((queryFn.mock.calls[0]?.[0] as { options: { env: unknown } }).options.env).toEqual({
      ...process.env,
      ...CHILD_DEFAULTS,
    });
  });

  it("gives the CLI the session's tool hooks", async () => {
    const queryFn = vi.fn((_input: { options: { hooks?: unknown } }) => createMockQuery());
    const client = new ClaudeSdkClient();
    client.setCachedModuleForTesting({ query: queryFn });
    const hooks = { PreToolUse: [{ matcher: "Bash", hooks: [async () => ({})] }] };

    await client.beginStreamingSession({ resolveOptions: () => ({ ...baseOptions(), hooks }) }).open();

    expect(queryFn.mock.calls[0]?.[0].options.hooks).toBe(hooks);
  });

  it("keeps a shell time limit the server's environment sets (autobyteus-483, AC-003)", async () => {
    vi.stubEnv("BASH_DEFAULT_TIMEOUT_MS", undefined);
    const queryFn = vi.fn((_input: { options: { env: Record<string, string> } }) => createMockQuery());
    const client = new ClaudeSdkClient();
    client.setCachedModuleForTesting({ query: queryFn });
    stubProcessEnvironment({ BASH_MAX_TIMEOUT_MS: "900000" });

    await client.beginStreamingSession({ resolveOptions: () => ({ ...baseOptions() }) }).open();

    expect(queryFn.mock.calls[0]?.[0].options.env)
      .toMatchObject({ BASH_MAX_TIMEOUT_MS: "900000", BASH_DEFAULT_TIMEOUT_MS: "7200000" });
  });

  it("warns once per open when the operator's environment disables CLI background tasks, without overriding it (OBS-2)", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const queryFn = vi.fn(() => createMockQuery());
      const client = new ClaudeSdkClient();
      client.setCachedModuleForTesting({ query: queryFn });
      stubProcessEnvironment({ CLAUDE_CODE_DISABLE_BACKGROUND_TASKS: "1" });
      await client.beginStreamingSession({ resolveOptions: () => ({ ...baseOptions() }) }).open();
      vi.stubEnv("CLAUDE_CODE_DISABLE_BACKGROUND_TASKS", undefined);
      await client.beginStreamingSession({ resolveOptions: () => ({ ...baseOptions() }) }).open();

      const warnings = warn.mock.calls.filter((call) => String(call[0]).includes("CLAUDE_CODE_DISABLE_BACKGROUND_TASKS"));
      expect(warnings).toHaveLength(1);
      expect((queryFn.mock.calls[0]?.[0] as { options: { env: Record<string, string> } }).options.env)
        .toMatchObject({ CLAUDE_CODE_DISABLE_BACKGROUND_TASKS: "1" });
    } finally {
      warn.mockRestore();
    }
  });

  it("passes only the run pass and relay address to Claude with API key", async () => {
    const query = vi.fn(() => createMockQuery());
    const client = new ClaudeSdkClient();
    client.setCachedModuleForTesting({ query });
    stubProcessEnvironment({ ANTHROPIC_API_KEY: "synthetic-inherited", CLAUDE_CODE_OAUTH_TOKEN: "synthetic-token" });
    const providerRelay = { baseUrl: "http://127.0.0.1:5000/relay/anthropic", pass: "rp_run", relayCredentialKind: "apiKey" as const };
    await client.beginStreamingSession({ resolveOptions: () => ({ ...baseOptions(), providerRelay }) }).open();
    const call = query.mock.calls[0]?.[0] as { options: { env: Record<string, string> } };
    expect(call.options.env).toMatchObject({ ...CHILD_DEFAULTS, ANTHROPIC_API_KEY: "rp_run", ANTHROPIC_BASE_URL: providerRelay.baseUrl });
    expect(call.options.env).not.toHaveProperty("CLAUDE_CODE_OAUTH_TOKEN");
    expect(call.options).not.toHaveProperty("providerRelay");
  });

  it("keeps original cli process-environment filtering separate from vault resolution", () => {
    const env = {
      CLAUDE_CODE_OAUTH_TOKEN: "synthetic-oauth",
      ANTHROPIC_API_KEY: "synthetic-api-key",
      CLAUDE_CODE_API_KEY: "synthetic-code-key",
      KEEP_ME: "preserved",
    };

    expect(buildClaudeSignInSpawnEnvironment(env)).toEqual({
      CLAUDE_CODE_OAUTH_TOKEN: "synthetic-oauth",
      KEEP_ME: "preserved",
      ...CHILD_DEFAULTS,
    });
  });

  it("passes stable query options for project skills, exact resume, MCP, and send_message_to tooling", async () => {
    const client = new ClaudeSdkClient();
    const queryMock = createMockQuery();
    const queryFn = vi.fn((input: unknown) => queryMock);

    client.setCachedModuleForTesting({
      query: queryFn,
    });

    const mcpServer = { transport: "mock" };
    const session = await client.beginStreamingSession({ resolveOptions: () => ({
      account: defaultAccount, systemPrompt: "",
      sessionBinding: { kind: "resume", sessionId: RESERVED_SESSION_ID },
      model: "haiku",
      workingDirectory: "/tmp/claude-client-query-options",
      mcpServers: { demo: mcpServer },
      allowedTools: [
        "Skill",
        "send_message_to",
        "mcp__autobyteus_agent_tools__send_message_to",
        "open_tab",
        "read_page",
        "mcp__autobyteus_agent_tools__open_tab",
        "mcp__autobyteus_agent_tools__read_page",
      ],
      permissionMode: "default",
    }) }).open();

    expect(typeof session.send).toBe("function");
    expect(queryFn).toHaveBeenCalledTimes(1);
    expect(queryFn).toHaveBeenCalledWith({
      prompt: expect.any(ClaudeSdkInputChannel),
      options: expect.objectContaining({
        model: "haiku",
        cwd: "/tmp/claude-client-query-options",
        resume: RESERVED_SESSION_ID,
        mcpServers: { demo: mcpServer },
        permissionMode: "default",
        settingSources: ["user", "project", "local"],
        tools: EXPECTED_ENABLED_BUILT_IN_TOOLS,
        disallowedTools: EXPECTED_DISALLOWED_BUILT_IN_TOOLS,
        allowedTools: expect.arrayContaining([
          "Skill",
          "send_message_to",
          "mcp__autobyteus_agent_tools__send_message_to",
          "open_tab",
          "read_page",
          "mcp__autobyteus_agent_tools__open_tab",
          "mcp__autobyteus_agent_tools__read_page",
        ]),
      }),
    });
    const firstCall = queryFn.mock.calls[0]?.[0] as {
      options?: Record<string, unknown>;
    };
    expect(firstCall.options?.tools).toEqual(EXPECTED_ENABLED_BUILT_IN_TOOLS);
    expect(firstCall.options?.disallowedTools).toEqual(EXPECTED_DISALLOWED_BUILT_IN_TOOLS);
    expect(firstCall.options).not.toHaveProperty("sessionId");
    expect(firstCall.options).not.toHaveProperty("additionalDirectories");
  });

  it("passes additional directories to the SDK when the session has them (semantic memory, REQ-006)", async () => {
    const client = new ClaudeSdkClient();
    const queryFn = vi.fn((_input: unknown) => createMockQuery());
    client.setCachedModuleForTesting({ query: queryFn });
    const folder = "/home/u/.autobyteus/server-data/memory/semantic/computer-use-operator";
    await client.beginStreamingSession({ resolveOptions: () => ({
      account: defaultAccount, systemPrompt: "", sessionBinding: { kind: "resume", sessionId: RESERVED_SESSION_ID }, model: "haiku",
      workingDirectory: "/tmp/claude-client-query-options", additionalDirectories: [folder], permissionMode: "default",
    }) }).open();
    const firstCall = queryFn.mock.calls[0]?.[0] as { options?: Record<string, unknown> };
    expect(firstCall.options?.cwd).toBe("/tmp/claude-client-query-options");
    expect(firstCall.options?.additionalDirectories).toEqual([folder]);
  });

  it("passes only SDK sessionId for a caller-reserved first conversation", async () => {
    const client = new ClaudeSdkClient();
    const queryFn = vi.fn(() => createMockQuery());
    client.setCachedModuleForTesting({ query: queryFn });

    await client.beginStreamingSession({ resolveOptions: () => ({
      account: defaultAccount, systemPrompt: "",
      sessionBinding: createSessionBinding(),
      model: "haiku",
      workingDirectory: "/tmp/claude-client-create-binding",
    }) }).open();

    const call = queryFn.mock.calls[0]?.[0] as { options: Record<string, unknown> };
    expect(call.options.sessionId).toBe(RESERVED_SESSION_ID);
    expect(call.options).not.toHaveProperty("resume");
  });

  it("loads user, project, and local Claude Code settings for normal turns", async () => {
    const client = new ClaudeSdkClient();
    const queryMock = createMockQuery();
    const queryFn = vi.fn((_input: unknown) => queryMock);

    client.setCachedModuleForTesting({
      query: queryFn,
    });

    await client.beginStreamingSession({ resolveOptions: () => ({
      account: defaultAccount, systemPrompt: "",
      sessionBinding: createSessionBinding(),
      model: "default",
      workingDirectory: "/tmp/claude-client-default-setting-sources",
    }) }).open();

    expect(queryFn).toHaveBeenCalledWith({
      prompt: expect.any(ClaudeSdkInputChannel),
      options: expect.objectContaining({
        settingSources: ["user", "project", "local"],
      }),
    });
  });

  it("forwards the typed effort option to the pinned Claude SDK and sets no thinking option", async () => {
    const client = new ClaudeSdkClient();
    const queryFn = vi.fn(() => createMockQuery());
    client.setCachedModuleForTesting({ query: queryFn });

    await client.beginStreamingSession({ resolveOptions: () => ({
      account: defaultAccount, systemPrompt: "",
      sessionBinding: createSessionBinding(),
      model: "opus",
      workingDirectory: "/tmp/claude-client-reasoning",
      effort: "high",
    }) }).open();

    expect(queryFn).toHaveBeenCalledWith(expect.objectContaining({
      options: expect.objectContaining({
        effort: "high",
      }),
    }));
    const options = (queryFn.mock.calls[0] as unknown as [{ options: Record<string, unknown> }])[0].options;
    expect(options).not.toHaveProperty("thinking");
  });


  it("forwards stderr diagnostics callback to Claude SDK query options when provided", async () => {
    const client = new ClaudeSdkClient();
    const queryMock = createMockQuery();
    const queryFn = vi.fn((_input: unknown) => queryMock);
    const stderr = vi.fn();

    client.setCachedModuleForTesting({
      query: queryFn,
    });

    await client.beginStreamingSession({ resolveOptions: () => ({
      account: defaultAccount, systemPrompt: "",
      sessionBinding: createSessionBinding(),
      model: "haiku",
      workingDirectory: "/tmp/claude-client-stderr",
      stderr,
    }) }).open();

    expect(queryFn).toHaveBeenCalledWith({
      prompt: expect.any(ClaudeSdkInputChannel),
      options: expect.objectContaining({
        stderr: expect.any(Function),
      }),
    });
  });

  it("uses user settings-source policy for model discovery", async () => {
    const client = new ClaudeSdkClient();
    const control = {
      supportedModels: vi.fn(async () => ["deepseek-v4-flash"]),
      interrupt: vi.fn(async () => undefined),
      close: vi.fn(() => undefined),
    };
    const queryFn = vi.fn(async (_input: unknown) => control);

    client.setCachedModuleForTesting({
      query: queryFn,
    });

    const models = await client.listModels({ account: defaultAccount });

    expect(models[0]?.model_identifier).toBe("deepseek-v4-flash");
    expect(queryFn).toHaveBeenCalledWith({
      prompt: expect.anything(),
      options: expect.objectContaining({
        permissionMode: "plan",
        settingSources: ["user"],
      }),
    });
    const discoveryCall = queryFn.mock.calls[0]?.[0] as { prompt: unknown; options: Record<string, unknown> };
    // A string prompt is written to the CLI as a user turn (C-15): discovery sends no message at all.
    expect(typeof discoveryCall.prompt).not.toBe("string");
    expect(discoveryCall.options).not.toHaveProperty("maxTurns");
    expect(discoveryCall.options).not.toHaveProperty("tools");
    expect(discoveryCall.options).not.toHaveProperty("disallowedTools");
  });

  it("lists every SDK row with its canonical model ID and picker presentation hint", async () => {
    const client = new ClaudeSdkClient();
    const control = {
      supportedModels: vi.fn(async () => [
        { value: "default", displayName: "Default (recommended)", resolvedModel: "claude-opus-5-5[1m]" },
        { value: "claude-fable-5[1m]", displayName: "Fable", resolvedModel: "claude-fable-5" },
        { value: "haiku", displayName: "Haiku", resolvedModel: "claude-haiku-4-5-20251001" },
        { value: "opus[1m]", displayName: "Opus (1M context)", resolvedModel: "claude-opus-5-5[1m]" },
        { value: "sonnet", displayName: "Sonnet" },
      ]),
      interrupt: vi.fn(async () => undefined),
      close: vi.fn(() => undefined),
    };
    client.setCachedModuleForTesting({ query: vi.fn(async () => control) });

    const models = await client.listModels({ account: defaultAccount });

    expect(models.map((model) => ({
      id: model.model_identifier,
      value: model.value,
      canonical: model.canonical_name,
      presentation: model.selection_presentation,
    }))).toEqual([
      {
        id: "default", value: "default", canonical: "claude-opus-5-5[1m]",
        presentation: { recommended: false, aliasOfModelIdentifier: "opus[1m]" },
      },
      {
        id: "claude-fable-5[1m]", value: "claude-fable-5[1m]", canonical: "claude-fable-5",
        presentation: { recommended: false, aliasOfModelIdentifier: null },
      },
      {
        id: "haiku", value: "haiku", canonical: "claude-haiku-4-5-20251001",
        presentation: { recommended: false, aliasOfModelIdentifier: null },
      },
      {
        id: "opus[1m]", value: "opus[1m]", canonical: "claude-opus-5-5[1m]",
        presentation: { recommended: true, aliasOfModelIdentifier: null },
      },
      {
        id: "sonnet", value: "sonnet", canonical: "sonnet",
        presentation: { recommended: false, aliasOfModelIdentifier: null },
      },
    ]);
  });

  it("passes the session's canUseTool callback through and injects no approval of its own", async () => {
    const client = new ClaudeSdkClient();
    const explicitCanUseTool: ClaudeSdkCanUseTool = vi.fn(async () => ({ behavior: "allow", updatedInput: {} }));
    const queryFn = vi.fn(() => createMockQuery());
    client.setCachedModuleForTesting({ query: queryFn });

    await client.beginStreamingSession({ resolveOptions: () => ({ ...baseOptions(), canUseTool: explicitCanUseTool }) }).open();
    await client.beginStreamingSession({ resolveOptions: () => ({ ...baseOptions() }) }).open();

    const guarded = (queryFn.mock.calls[0]?.[0] as { options: { canUseTool: ClaudeSdkCanUseTool } }).options.canUseTool;
    await expect(guarded("test", {}, {})).resolves.toEqual({ behavior: "allow", updatedInput: {} });
    expect(explicitCanUseTool).toHaveBeenCalledWith("test", {}, {});
    expect((queryFn.mock.calls[1]?.[0] as { options: Record<string, unknown> }).options).not.toHaveProperty("canUseTool");
  });

});
