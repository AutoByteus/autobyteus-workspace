#!/usr/bin/env node
// Scripted stand-in for the four agent runtime CLIs (Settings → Agent Runtimes, ticket runtime-lifecycle-review).
// Link it as `codex`, `claude`, `agy` or `grok`; the link's name picks the runtime. No account, no network.
// The signed-out answers are the real CLIs' own (codex-cli 0.163.0, Claude Code 2.1.302, agy 1.4.3, grok 1.0.62,
// captured in an empty HOME); signed-in, update and login texts are illustrative.
//
// State: files in $FAKE_RUNTIME_STATE_DIR, read on every call, so a test switches a runtime by writing a file.
//   <runtime>-version            installed version (codex 0.150.0, claude 2.1.200, agy 1.4.3, grok 1.0.62)
//   codex-account                signedOut | signedIn | notRequired           (default signedOut)
//   claude-account / agy-account / grok-account   signedOut | signedIn         (default signedOut)
//   codex-update-to              version `codex update` installs (default 0.163.0)
//   claude-update                upToDate (exit 0, version unchanged) | fail   (default upToDate)
//   agy-update                   fail (exit 1, coloured error) | succeed        (default fail)
//   grok-session-signed-out      `refuse`: signed out, Grok ACP `session/new` answers "Authentication required"
//   grok-channel                 stable | alpha | none (default none; opt in only with vendor sources stubbed)
//   grok-switch                  refuse (default) | succeed; grok-unified-version defaults to 2.0.25
//   grok-switch-finish           wait to hold a successful switch in progress; complete to release it
//   grok-latest                  latest version `grok update --check --json` reports (default = installed)
//   <codex|grok>-login           write `complete` to let a waiting login finish signed in
//   codex-models                 comma-separated model ids for app-server `model/list` (default gpt-5.6-luna)
//   codex-unlisted-model         `refuse`: a turn sent with a model that `codex-models` doesn't list fails as Codex's
//                                does for a model the account no longer has; every turn's model in codex-turn-models.log
//   codex-resume                 fail, or hold until release-resume=complete (with codex-track-accounts)
//   codex-track-accounts         yes records synthetic turns, keeps thread ids on resume and supports
//                                holdLimit (fail on release-limit=complete) and expire (401 retry) in codex-turn.
//   codex-turn                   inProgress (a turn runs until it is stopped) | complete (each turn ends at once,
//                                with no output, as a real turn ends) | held (it ends as complete once
//                                release-turn=complete)                                             (default inProgress)
//   codex-reply                  text a completing turn answers with, as one assistant message (default: no output)
//   <account file>-used          Codex and Claude: an account's own used percent of its first limit, in place of the
//                                recorded one (`<account file>`: <runtime>-account, or -account-<added id>)
//   grok-turn / agy-turn         complete or inProgress; agy also held, and background (the turn ends, its background
//                                command goes on)
//   claude-turn                  complete; command (it runs a command until it is stopped, and then says what Claude Code
//                                2.1.354 says of a stopped call: the user doesn't want to proceed); default: a turn runs until it is stopped
// A turn of Grok or Antigravity is recorded in turns.jsonl as Codex's is, Claude's in claude-turns.jsonl; every reopened
// conversation in resumes.jsonl. Grok and Antigravity don't know a conversation that was begun on another account.
// The Claude Agent SDK's own start (stream-json) gets one model, `claude-fake-sonnet`; the `claude-models` state file
// changes that while a server runs: comma-separated model ids (a CLI update starts offering a model), or `none` (the CLI
// offers no model, as when it fails or is signed out).
// Usage limits (autobyteus-303 `list_available_agent_runtimes`), answered from the recorded, redacted answers in
// `tests/fixtures/usage-limits/`:
//   Codex app-server `account/rateLimits/read`, Claude SDK control request `get_usage`, `agy -p /usage --output-format
//   json`, Grok ACP (`grok agent --no-leader stdio`: `initialize` with its models, then `_x.ai/billing` or `_x.ai/account/usage`).
//   codex-account                also `error` (account/read answers a JSON-RPC error: sign-in can't be told)
//   codex-rate-limits            exhausted (recorded: weekly used up, no credits) | credits (same, with credits) | hang
//   claude-usage                 recorded (default) | hang
//   claude-auth                  hang (`auth status` never ends)
//   agy-models                   the `agy models` lines when signed in (default `gemini-3.8-flash-low\tGemini test`)
//   agy-models-mode / agy-usage  hang (never ends) | fail (exit 1)        (agy-usage default: the recorded answer)
//   grok-version-mode            hang (`grok --version` never ends) | fail | unmarked (no [unified] suffix)
//   grok-auth-info               unsupported (older 1.x has no identity method); default: account email
//   grok-account                 also error (`grok models` fails)
//   grok-account-usage           optional Grok 2.x JSON answer (billing method unavailable); default: 1.x billing
//   grok-acp-models              JSON array of ACP `availableModels` (default one model, grok-4.7)
// Records: <runtime>-<command>.pid (pid of a running login/update), emitted-secrets.log (every secret-looking
// value this fake printed, so a secret scan can prove it had something to find), app-server-requests.log,
// codex-thread-start-configs.jsonl (each `thread/start` params.config, e.g. its Agent Tools MCP server),
// agy-tool-server-configs.jsonl (each Antigravity run's `.agents/mcp_config.json`, read from its project),
// codex-thread-start-instructions.jsonl (each `thread/start` params.baseInstructions, the run's prompt; same order),
// claude-stdin-frames.log (`<type> <subtype>` of every frame the SDK wrote to the CLI, so a test can prove no `user`
// message was sent), grok-acp-requests.log, hung-pids.log (`<runtime> <step> <pid>` of every call told to hang), and
// codex-app-server.pids (every app-server started), cli-calls.log (`<epoch ms> <pid> <runtime> <args>` of every call).
// `grok login --oauth` ignores SIGTERM, as a CLI that keeps waiting for its browser callback does.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import readline from "node:readline";

const name = path.basename(process.argv[1]);
const args = process.argv.slice(2);
const joined = args.join(" ");
const stateDir = process.env.FAKE_RUNTIME_STATE_DIR;
if (!stateDir) {
  process.stderr.write("FAKE_RUNTIME_STATE_DIR is not set\n");
  process.exit(70);
}
// A second login is selected only by the actual vendor variable the node provided.
// Keep all synthetic state outside the account folder.
const location = { codex: process.env.CODEX_HOME, claude: process.env.CLAUDE_CONFIG_DIR,
  grok: process.env.GROK_AUTH_PATH, agy: process.env.HOME }[name];
const addedId = location?.match(/\/agent-runtime-accounts\/[^/]+\/([0-9a-f-]{36})(?:\/auth\.json)?$/)?.[1];
const accountFile = addedId ? `${name}-account-${addedId}` : `${name}-account`;
const state = (file, fallback) => {
  try { return fs.readFileSync(path.join(stateDir, file), "utf8").trim() || fallback; } catch { return fallback; }
};
const write = (file, value) => fs.writeFileSync(path.join(stateDir, file), value);
const out = (text) => process.stdout.write(text);
const err = (text) => process.stderr.write(text);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const secret = (value) => { fs.appendFileSync(path.join(stateDir, "emitted-secrets.log"), `${value}\n`); return value; };
const recordPid = (label) => write(`${name}-${label}.pid`, String(process.pid));
const waitFor = async (file) => { while (state(file, "wait") !== "complete") await sleep(200); write(file, "wait"); };
const append = (file, line) => fs.appendFileSync(path.join(stateDir, file), `${line}\n`);
/** A call told to hang: records its pid and never ends (until it is killed). */
const hang = (step) => { append("hung-pids.log", `${name} ${step} ${process.pid}`); return new Promise(() => setInterval(() => undefined, 60_000)); };
// Every call: `<epoch ms> <pid> <runtime> <args>` (cli-calls.log), so a test can see what ran and when.
append("cli-calls.log", `${Date.now()} ${process.pid} ${name} ${joined}`);
const usageFixture = (file) => fs.readFileSync(path.join(path.dirname(fs.realpathSync(process.argv[1])), "usage-limits", file), "utf8");
/** An account's own used percent, so two accounts can have different limits; null: the recorded answer as it is. */
const ownUsedPercent = () => (state(`${accountFile}-used`, "") ? Number(state(`${accountFile}-used`, "")) : null);

const DEFAULT_VERSIONS = { codex: "0.150.0", claude: "2.1.200", agy: "1.4.3", grok: "1.0.62" };
const version = () => state(`${name}-version`, DEFAULT_VERSIONS[name]);
const grokVersionMode = name === "grok" ? state("grok-version-mode", "") : "";
const grokUnified = name === "grok" && version().startsWith("2.") && grokVersionMode !== "unmarked";

/** A conversation of this account; `reopen` records the request and answers whether the account has it. */
const conversations = {
  begin: (id) => append("conversations.jsonl", JSON.stringify({ id, account: addedId ?? "default" })),
  reopen: (id) => {
    append("resumes.jsonl", JSON.stringify({ threadId: id, account: addedId ?? "default" }));
    return state("conversations.jsonl", "").split("\n").filter(Boolean).map((line) => JSON.parse(line))
      .some((one) => one.id === id && one.account === (addedId ?? "default"));
  },
};
const recordTurn = (file, threadId, text) =>
  append(file, JSON.stringify({ threadId, text, account: addedId ?? "default", pid: process.pid }));
const email = () => secret(state(accountFile + "-email", name + (addedId ? "-added" : "-own") + "@example.invalid"));
const codexAppServer = () => {
  const send = (value) => out(`${JSON.stringify(value)}\n`);
  let thread = 0;
  let turn = 0;
  append("codex-app-server.pids", String(process.pid));
  readline.createInterface({ input: process.stdin }).on("line", (line) => {
    const message = JSON.parse(line);
    fs.appendFileSync(path.join(stateDir, "app-server-requests.log"), `${message.method}\n`);
    if (message.id === undefined) return;
    let result = {};
    switch (message.method) {
      case "initialize":
        result = { userAgent: `autobyteus/${version()} (fake)`, codexHome: path.join(stateDir, "codex-home"), platformFamily: "unix", platformOs: "macos" };
        break;
      case "account/read": {
        const account = state(accountFile, "signedOut");
        if (account === "error") { send({ id: message.id, error: { code: -32603, message: "account service unavailable" } }); return; }
        result = account === "signedIn"
          ? { account: { type: "chatgpt", ...(state("codex-workspaces", "") === "pair"
            ? { email: secret("codex-pair@example.invalid"), workspaceName: addedId ? "Studio" : "Personal" }
            : { email: email() }), planType: "plus" }, requiresOpenaiAuth: true, workspaceRouting: null }
          : { account: null, requiresOpenaiAuth: account !== "notRequired", workspaceRouting: null };
        break;
      }
      case "model/list":
        result = {
          data: state("codex-models", "gpt-5.6-luna").split(",").map((id, index) => ({
            id, model: id, upgrade: null, upgradeInfo: null, displayName: id.toUpperCase(), description: "Scripted test model.",
            hidden: false, supportedReasoningEfforts: [{ reasoningEffort: "medium", description: "Balanced" }],
            defaultReasoningEffort: "medium", inputModalities: ["text"], supportsPersonality: false, isDefault: index === 0,
          })),
          nextCursor: null,
        };
        break;
      case "account/rateLimits/read": {
        const mode = state("codex-rate-limits", "exhausted");
        if (mode === "hang") { append("hung-pids.log", `codex rateLimits ${process.pid}`); return; }
        const answer = JSON.parse(usageFixture("codex-rate-limits-exhausted.json"));
        if (mode === "credits") {
          for (const entry of [answer.rateLimits, ...Object.values(answer.rateLimitsByLimitId)]) entry.credits = { hasCredits: true, unlimited: false, balance: "12" };
          answer.ordinaryUsageAllowed = true;
        }
        if (ownUsedPercent() !== null) {
          for (const entry of [answer.rateLimits, ...Object.values(answer.rateLimitsByLimitId)]) {
            entry.primary.usedPercent = ownUsedPercent();
            entry.rateLimitReachedType = null;
          }
          answer.ordinaryUsageAllowed = true;
        }
        result = answer;
        break;
      }
      case "thread/start":
        append("codex-thread-start-configs.jsonl", JSON.stringify(message.params?.config ?? null));
        append("codex-thread-start-instructions.jsonl", JSON.stringify(message.params?.baseInstructions ?? null));
        thread += 1;
        result = { thread: { id: `fake-thread-${process.pid}-${thread}` } };
        append("starts.jsonl", JSON.stringify({ account: addedId ?? "default" }));
        if (state("codex-start", "") === "fail") { send({ id: message.id, error: { code: -32603, message: "stand-in start failure" } }); return; }
        if (state("codex-start", "") === "hold") { const held = result; void waitFor("release-start").then(() => send({ id: message.id, result: held })); return; }
        break;
      case "thread/backgroundTerminals/list":
        result = { data: [], nextCursor: null };
        break;
      case "thread/resume":
        if (state("codex-track-accounts", "") === "yes") {
          append("resumes.jsonl", JSON.stringify({ threadId: message.params.threadId, account: addedId ?? "default" }));
          const mode = state("codex-resume", "");
          if (mode === "fail") {
            send({ id: message.id, error: { code: -32603, message: "stand-in resume failure" } });
            return;
          }
          result = { thread: { id: message.params.threadId } };
          if (mode === "hold") {
            void waitFor("release-resume").then(() => send({ id: message.id, result }));
            return;
          }
          break;
        }
        thread += 1;
        result = { thread: { id: `fake-thread-${process.pid}-${thread}` } };
        break;
      case "turn/start":
        turn += 1;
        result = { turn: { id: `fake-turn-${process.pid}-${turn}` } };
        send({ id: message.id, result });
        // By default the turn stays in progress: the agent keeps running until it is stopped.
        send({ method: "turn/started", params: { threadId: message.params?.threadId, turn: result.turn } });
        if (state("codex-unlisted-model", "") === "refuse") {
          const model = message.params?.model ?? null;
          append("codex-turn-models.log", String(model));
          if (!state("codex-models", "gpt-5.6-luna").split(",").includes(model)) {
            const threadId = message.params?.threadId;
            // What a ChatGPT account answers for a model it no longer has (recorded from a real Codex run).
            const error = { message: JSON.stringify({ detail: `The '${model}' model is not supported when using Codex with a ChatGPT account.` }), codexErrorInfo: "other" };
            send({ method: "error", params: { threadId, turnId: result.turn.id, error, willRetry: false } });
            send({ method: "thread/status/changed", params: { threadId, status: { type: "failed" } } });
            send({ method: "turn/completed", params: { threadId, turn: { id: result.turn.id, status: "failed", error } } });
            return;
          }
        }
        if (state("codex-track-accounts", "") === "yes") {
          const threadId = message.params.threadId;
          const text = message.params.input.map(item => item.text ?? "").join(" ");
          append("turns.jsonl", JSON.stringify({ threadId, text, account: addedId ?? "default" }));
          if (state("codex-turn", "") === "expire") {
            write(accountFile, "signedOut");
            const error = { message: "Unauthorized", codexErrorInfo: "unauthorized" };
            send({ method: "error", params: { threadId, turnId: result.turn.id, error, willRetry: true } });
          }
          if (state("codex-turn", "") === "holdLimit") {
            void waitFor("release-limit").then(() => {
              const error = { message: "You've hit your usage limit.", codexErrorInfo: "usageLimitExceeded" };
              send({ method: "error", params: { threadId, turnId: result.turn.id, error, willRetry: false } });
              send({ method: "thread/status/changed", params: { threadId, status: { type: "failed" } } });
              send({ method: "turn/completed", params: { threadId, turn: { id: result.turn.id, status: "failed", error } } });
            });
          }
        }
        {
          const threadId = message.params?.threadId;
          const turnId = result.turn.id;
          const complete = () => {
            const reply = state("codex-reply", "");
            if (reply) {
              const item = { type: "agentMessage", id: `${turnId}-reply`, text: reply };
              send({ method: "item/started", params: { threadId, turnId, item: { ...item, text: "" } } });
              send({ method: "item/agentMessage/delta", params: { threadId, turnId, itemId: item.id, delta: reply } });
              send({ method: "item/completed", params: { threadId, turnId, item } });
            }
            send({ method: "thread/status/changed", params: { threadId, status: { type: "idle" } } });
            send({ method: "turn/completed", params: { threadId, turn: { id: turnId, status: "completed", error: null } } });
          };
          if (state("codex-turn", "inProgress") === "complete") complete();
          if (state("codex-turn", "") === "held") void waitFor("release-turn").then(complete);
        }
        return;
      case "turn/interrupt":
        void (async () => {
          // Told to hold: every interrupt waits until the test takes the hold away.
          if (state("codex-interrupt", "") === "hold") write("interrupt-held", "yes");
          while (state("codex-interrupt", "") === "hold") await sleep(50);
          // Codex 0.160's order for a Stop: the response, then idle, then the interrupted turn.
          send({ id: message.id, result: {} });
          send({ method: "thread/status/changed", params: { threadId: message.params?.threadId, status: { type: "idle" } } });
          send({ method: "turn/completed", params: { threadId: message.params?.threadId, turn: { id: message.params?.turnId, status: "interrupted", error: null } } });
        })();
        return;
      default:
        result = {};
    }
    send({ id: message.id, result });
  }).on("close", () => process.exit(0));
};

/** Grok's ACP agent over stdio: `initialize` (its models in `_meta.modelState`) and identity and usage extensions. */
const grokAcpAgent = () => {
  const send = (value) => out(`${JSON.stringify(value)}\n`);
  // The order of Grok 1.0.x's own prompts (tests/fixtures/grok-acp/prompt.jsonl and cancel.jsonl), without its bookkeeping.
  let prompt = null;
  const endPrompt = (stopReason) => {
    const { id, sessionId, promptId } = prompt;
    prompt = null;
    const note = (method, params) => send({ jsonrpc: "2.0", method, params: { sessionId, ...params } });
    note("_x.ai/queue/changed", { entries: [] });
    note("_x.ai/session_notification", { update: { sessionUpdate: "turn_completed", prompt_id: promptId, stop_reason: stopReason } });
    note("_x.ai/session/prompt_complete", { promptId, stopReason, agentResult: null });
    send({ jsonrpc: "2.0", id, result: { stopReason } });
  };
  /** A session is open once the program has read the tools it was given, as the real one does. */
  const openSession = async (message, sessionId) => {
    for (const { type, url } of message.params?.mcpServers ?? []) {
      if (type === "http") await fetch(url, { method: "POST",
        headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }) }).then((answer) => answer.text());
    }
    send({ jsonrpc: "2.0", id: message.id, result: { sessionId } });
  };
  readline.createInterface({ input: process.stdin }).on("line", (line) => {
    if (!line.trim()) return;
    const message = JSON.parse(line);
    append("grok-acp-requests.log", message.method ?? "response");
    if (message.method === "session/cancel" && prompt) return endPrompt("cancelled");
    if (message.id === undefined || !message.method) return;
    if (message.method === "session/new") {
      // Opt-in: what Grok CLI 1.0.97 answers when signed out.
      if (state("grok-session-signed-out", "") === "refuse" && state(accountFile, "signedOut") !== "signedIn")
        return send({ jsonrpc: "2.0", id: message.id, error: { code: -32000, message: "Authentication required", data: "no auth method id provided" } });
      const sessionId = randomUUID();
      conversations.begin(sessionId);
      return void openSession(message, sessionId);
    }
    if (message.method === "session/load") {
      const { sessionId } = message.params;
      if (conversations.reopen(sessionId)) return void openSession(message, sessionId);
      return send({ jsonrpc: "2.0", id: message.id, error: { code: -32603, message: "Internal error", data: { code: "FS_NOT_FOUND" } } });
    }
    if (message.method === "session/set_config_option") return send({ jsonrpc: "2.0", id: message.id, result: { configOptions: [] } });
    if (message.method === "session/prompt") {
      const { sessionId } = message.params;
      prompt = { id: message.id, sessionId, promptId: randomUUID() };
      const text = message.params.prompt.map((block) => block.text ?? "").join(" ");
      recordTurn("turns.jsonl", sessionId, text);
      send({ jsonrpc: "2.0", method: "_x.ai/queue/changed", params: { sessionId, entries: [], runningPromptId: prompt.promptId, runningText: text, runningKind: "prompt" } });
      send({ jsonrpc: "2.0", method: "session/update", params: { sessionId, update: { sessionUpdate: "agent_message_chunk", content: { type: "text", text: "Working on it." } } } });
      if (state("grok-turn", "complete") === "complete") endPrompt("end_turn");
      return;
    }
    if (message.method === "initialize") {
      const availableModels = JSON.parse(state("grok-acp-models",
        JSON.stringify([{ modelId: "grok-4.7", name: "Grok 4.7", _meta: { totalContextTokens: 256000 } }])));
      return send({ jsonrpc: "2.0", id: message.id, result: { protocolVersion: 1, agentCapabilities: { loadSession: true, mcpCapabilities: { http: true, sse: true } }, authMethods: [],
        _meta: { modelState: { currentModelId: availableModels[0]?.modelId ?? null, availableModels } } } });
    }
    if (message.method === "_x.ai/auth/info" && state("grok-auth-info", "") !== "unsupported") {
      const result = state(accountFile, "signedOut") === "signedIn" ? { email: email() } : {};
      return send({ jsonrpc: "2.0", id: message.id, result });
    }
    const usage = state("grok-account-usage", "");
    if (usage && message.method === "_x.ai/account/usage") {
      return send({ jsonrpc: "2.0", id: message.id, result: JSON.parse(usage) });
    }
    if (!usage && message.method === "_x.ai/billing") return send({ jsonrpc: "2.0", id: message.id, result: JSON.parse(usageFixture("grok-billing.json")) });
    send({ jsonrpc: "2.0", id: message.id, error: { code: -32601, message: `fake grok: ${message.method} not scripted` } });
  }).on("close", () => process.exit(0));
};

const main = async () => {
  // 1.x would send this as a prompt. Refuse it instead; cli-calls.log records the offending arguments.
  if (name === "grok" && joined === "whoami" && !grokUnified) return process.exit(64);
  if (name === "grok" && joined === "whoami" || name === "agy" && joined === "login --status") {
    if (state(accountFile, "signedOut") !== "signedIn") return out("Not signed in\n");
    return out((name === "grok" ? "Logged in as " : "Signed in as ") + email() + "\n");
  }
  // The interactive fixture requires a real terminal and never reads a vendor credential.
  const login = { claude: "auth login", agy: "login", codex: "login", grok: "login --oauth" };
  if (joined === login[name] && state("interactive", "") === "yes") {
    recordPid("login");
    if (!process.stdin.isTTY) process.exit(2);
    out(secret("FAKE-SECRET-pty-prompt") + "\n");
    process.stdout.on("resize", () => out("size:" + process.stdout.columns + "x" + process.stdout.rows + "\n"));
    readline.createInterface({ input: process.stdin }).once("line", line => {
      if (line === "FAKE-SECRET-input") write(accountFile, state(`${name}-login-leaves`, "signedIn"));
      else process.exitCode = 1;
      out("login finished\n");
      process.stdin.pause();
    });
    return;
  }
  if ((name === "claude" && joined === "auth login") || (name === "agy" && joined === "login")) {
    write(accountFile, "signedIn");
    return;
  }
  if (joined === (name === "claude" ? "auth logout" : "logout")) {
    write(accountFile, "signedOut");
    return out(secret("FAKE-SECRET-logout"));
  }
  if (name === "grok" && joined === "--version" && grokVersionMode === "hang") return hang("version");
  if (joined === "--version") {
    if (name === "codex") return out(`codex-cli ${version()}\n`);
    if (name === "claude") return out(`${version()} (Claude Code)\n`);
    if (name === "agy") return out(`${version()}\n`);
    if (name === "grok") {
      if (grokVersionMode === "fail") process.exitCode = 1;
      return out(`grok ${version()} (1474f9cbdd91)${grokUnified ? " [unified]" : ""}\n`);
    }
  }
  if (name === "codex") {
    if (args.includes("app-server")) return codexAppServer();
    if (joined === "login") {
      recordPid("login");
      out("Starting local login server on http://localhost:1455.\nIf your browser did not open, navigate to this URL to authenticate:\n\n");
      out(`${secret("https://auth.openai.com/oauth/authorize?response_type=code&client_id=app_FAKE&code_challenge=FAKE-SECRET-codex-challenge&state=FAKE-SECRET-codex-state")}\n`);
      await waitFor("codex-login");
      write(accountFile, "signedIn");
      return out("Successfully logged in\n");
    }
    if (joined === "update") {
      recordPid("update");
      const target = state("codex-update-to", "0.163.0");
      for (const line of ["Checking for updates…", `Downloading codex ${target}…`, "Installing…"]) { out(`${line}\n`); await sleep(700); }
      write("codex-version", target);
      return out(`Updated to ${target}\n`);
    }
  }
  if (name === "claude") {
    // Started by the Claude Agent SDK (stream-json): answer its control requests with one model, as
    // `claude-owned-sdk-cli.mjs` does; used for the Claude model list behind application launch readiness.
    if (args.includes("--input-format") && args.includes("stream-json")) {
      const openMessages = [];
      const [, start, sessionId] = / --(session-id|resume)[ =](\S+)/.exec(` ${joined}`) ?? [];
      if (start === "resume") conversations.reopen(sessionId);
      const message = (type, content) => out(`${JSON.stringify({ type, session_id: sessionId, uuid: randomUUID(), parent_tool_use_id: null,
        message: { id: "msg_" + randomUUID(), type: "message", role: type, model: "claude-fake-sonnet", content } })}\n`);
      let commandId = null;
      const result = (value) => out(`${JSON.stringify({ type: "result", duration_ms: 1, duration_api_ms: 1, num_turns: 1,
        session_id: sessionId, uuid: randomUUID(), user_message_uuids: openMessages.splice(0), total_cost_usd: 0, usage: {},
        permission_denials: [], ...value })}\n`);
      readline.createInterface({ input: process.stdin }).on("line", (line) => {
        const frame = JSON.parse(line);
        append("claude-stdin-frames.log", `${frame.type} ${frame.request?.subtype ?? frame.message?.role ?? "-"}`);
        if (frame.type === "user") {
          openMessages.push(frame.uuid);
          recordTurn("claude-turns.jsonl", sessionId, frame.message?.content);
          const kind = state("claude-turn", "");
          if (kind === "complete" || kind === "command")
            out(`${JSON.stringify({ type: "system", subtype: "init", session_id: sessionId, uuid: randomUUID(), cwd: process.cwd(), tools: [],
              mcp_servers: [], model: "claude-fake-sonnet", permissionMode: "default", apiKeySource: "none" })}\n`);
          if (kind === "command") {
            commandId = "toolu_" + randomUUID();
            message("assistant", [{ type: "tool_use", id: commandId, name: "Bash", input: { command: "sleep 600" } }]);
          }
          if (kind === "complete") {
            result({ subtype: "success", is_error: false, result: "Done.", stop_reason: "end_turn", modelUsage: {} });
          }
        }
        if (frame.type !== "control_request") return;
        if (frame.request?.subtype === "get_usage") {
          if (state("claude-usage", "recorded") === "hang") { append("hung-pids.log", `claude get_usage ${process.pid}`); return; }
          const usage = JSON.parse(usageFixture("claude-get-usage.json"));
          if (ownUsedPercent() !== null) {
            usage.rate_limits.five_hour.utilization = ownUsedPercent();
            usage.rate_limits.limits[0].percent = ownUsedPercent();
          }
          out(`${JSON.stringify({ type: "control_response", response: { subtype: "success", request_id: frame.request_id,
            response: usage } })}\n`);
          return;
        }
        // The interrupted turn's result, after the interrupt's response; told to ignore, the turn just goes on.
        if (frame.request?.subtype === "interrupt" && state("claude-interrupt", "") !== "ignore")
          setTimeout(() => {
            if (commandId) message("user", [{ type: "tool_result", tool_use_id: commandId, is_error: true, content: "The user doesn't want to proceed with this tool use. The tool use was rejected (eg. if it was a file edit, the new_string was NOT written to the file). STOP what you are doing and wait for the user to tell you how to proceed." }]);
            commandId = null;
            result({ subtype: "error_during_execution", is_error: true, errors: [] });
          }, 20);
        const offered = state("claude-models", "claude-fake-sonnet");
        const models = offered === "none" ? [] : offered.split(",").map((id) => ({
          value: id, displayName: id === "claude-fake-sonnet" ? "Claude Fake Sonnet" : id, description: "Scripted test model." }));
        out(`${JSON.stringify({ type: "control_response", response: { subtype: "success", request_id: frame.request_id,
          response: { commands: [], models, account: {}, output_style: "default", available_output_styles: [] } } })}\n`);
      }).on("close", () => process.exit(0));
      return;
    }
    if (joined === "auth status --json") {
      if (state("claude-auth", "") === "hang") return hang("auth");
      // Claude 2.1.354 with an inherited API key answers for the key, not the sign-in: no email or organization.
      if (process.env.ANTHROPIC_API_KEY) {
        out(`${JSON.stringify({ loggedIn: true, authMethod: "api_key", apiProvider: "firstParty" }, null, 2)}\n`);
        return;
      }
      if (state(accountFile, "signedOut") === "signedIn") {
        out(`${JSON.stringify({ loggedIn: true, authMethod: "claude.ai", apiProvider: "firstParty", email: email(), orgName: state(accountFile + "-org", "North"), orgId: secret("FAKE-SECRET-claude-org"), subscriptionType: "max" }, null, 2)}\n`);
        return;
      }
      // Claude 2.1.302 signed out: this JSON on stdout and exit code 1.
      out(`${JSON.stringify({ loggedIn: false, authMethod: "none", apiProvider: "firstParty", analyticsDisabled: false, projectsDirectory: path.join(stateDir, "claude-config", "projects"), configDirectory: path.join(stateDir, "claude-config") }, null, 2)}\n`);
      process.exitCode = 1;
      return;
    }
    if (joined === "update") {
      recordPid("update");
      out(`Current version: ${version()}\nChecking for updates to latest version...\n`);
      await sleep(600);
      if (state("claude-update", "upToDate") === "fail") { err("Error: EACCES: permission denied, rename '/fake/claude/versions/tmp'\n"); process.exitCode = 1; return; }
      return out("Claude is up to date!\n");
    }
  }
  if (name === "agy") {
    // The agent itself: one conversation per process, turns over stdin; a stop is the end of the process.
    if (args.includes("--input-format")) {
      const requested = args.includes("--conversation") ? args[args.indexOf("--conversation") + 1] : null;
      if (requested && !conversations.reopen(requested)) { err(`warning: conversation "${requested}" not found\n`); process.exitCode = 1; return; }
      const conversation_id = requested ?? randomUUID();
      if (!requested) conversations.begin(conversation_id);
      const emit = (value) => out(`${JSON.stringify(value)}\n`);
      emit({ event: "init", conversation_id, init: { agent: args[args.indexOf("--agent") + 1], model: args[args.indexOf("--model") + 1],
        cwd: process.cwd(), permission_mode: "always-proceed", tools: ["view_file", "write_to_file", "replace_file_content", "grep_search",
          "list_dir", "find_by_name", "run_command", "generate_image"] } });
      let step = 0;
      // The run's tool server as the program finds it in its project (the current directory).
      const toolServers = path.join(process.cwd(), ".agents", "mcp_config.json");
      if (fs.existsSync(toolServers)) append("agy-tool-server-configs.jsonl", JSON.stringify(JSON.parse(fs.readFileSync(toolServers, "utf8"))));
      readline.createInterface({ input: process.stdin }).on("line", (line) => {
        if (!line.trim()) return;
        recordTurn("turns.jsonl", conversation_id, String(JSON.parse(line).message?.content ?? ""));
        const mode = state("agy-turn", "complete");
        if (mode === "inProgress") return;
        if (mode === "background") {
          // As the real program: the command runs in its own process group, and its step stays open when the turn ends.
          const command = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { detached: true, stdio: "ignore" });
          write("agy-background.pid", String(command.pid));
          emit({ event: "step_update", step_update: { conversation_id, step_index: ++step, step_type: "tool", state: "ACTIVE", tool_name: "run_command",
            tool_info: { parameters: { CommandLine: "npm run watch", IsDaemon: true } } } });
        }
        const finish = () => {
          emit({ event: "step_update", step_update: { conversation_id, step_index: ++step, step_type: "agent_response", state: "DONE", text_delta: "Done." } });
          emit({ event: "result", result: { conversation_id, status: "SUCCESS", response: "Done." } });
        };
        if (mode === "held") void waitFor("release-turn").then(finish);
        else finish();
      }).on("close", () => process.exit(0));
      return;
    }
    if (joined === "--help") return out("--agent --new-project --add-dir --conversation --input-format --output-format --dangerously-skip-permissions\n");
    if (joined === "models") {
      const mode = state("agy-models-mode", "");
      if (mode === "hang") return hang("models");
      if (mode === "fail") { err("Error: model service unavailable\n"); process.exitCode = 1; return; }
      if (state(accountFile, "signedOut") === "signedIn") return out(`${state("agy-models", "gemini-3.8-flash-low\tGemini test").replace(/\\t/g, "\t").replace(/\\n/g, "\n")}\n`);
      // agy 1.4.3 signed out (empty HOME).
      err("Fetching available models...\nError: Please sign in to view available models. Launch the CLI without arguments to sign in.\n");
      process.exitCode = 1;
      return;
    }
    if (joined === "-p /usage --output-format json") {
      const mode = state("agy-usage", "recorded");
      if (mode === "hang") return hang("usage");
      if (mode === "fail") { err("Error: usage unavailable\n"); process.exitCode = 1; return; }
      return out(usageFixture("antigravity-usage.json"));
    }
    if (joined === "update") {
      recordPid("update");
      out("Checking for updates...\n");
      await sleep(1500);
      if (state("agy-update", "fail") === "succeed") { write("agy-version", "1.5.0"); return out("Updated to 1.5.0\n"); }
      err("\u001b[31mError:\u001b[0m update failed: permission denied writing /fake/agy/bin/agy\n");
      process.exitCode = 1;
      return;
    }
  }
  if (name === "grok") {
    if (args[0] === "agent" && args.includes("--help")) {
      return out("Run the agent over ACP.\n\nUsage: grok agent [OPTIONS] <COMMAND>\n\nCommands:\n  stdio  Serve ACP over stdio\n\nOptions:\n      --no-leader\n");
    }
    if (args[0] === "agent" && args.at(-1) === "stdio") return grokAcpAgent();
    if (joined === "models") {
      if (state(accountFile, "signedOut") === "error") return process.exit(2);
      // grok 1.0.62 in an empty HOME prints this with exit 0.
      if (state(accountFile, "signedOut") === "signedOut") return out("You are not authenticated.\n\nDefault model: grok-4.6\n\nAvailable models:\n  * grok-4.6 (default)\n  - grok-4.5\n");
      return out("Default model: grok-4.6\n\nAvailable models:\n  * grok-4.6 (default)\n  - grok-4.5\n");
    }
    if (joined === "update") {
      write("grok-version", state("grok-latest", version()));
      return out("Updated.\n");
    }
    if (joined === "update --check --json") {
      const latest = state("grok-latest", version());
      const channel = state("grok-channel", "none");
      return out(`${JSON.stringify({ currentVersion: version(), latestVersion: latest, updateAvailable: latest !== version(), installer: "internal", channel: channel === "none" ? undefined : channel, autoUpdate: null, error: null })}\n`);
    }
    if (joined === "update --channel unified") {
      recordPid("switch");
      if (state("grok-switch", "refuse") !== "succeed") {
        err("can't switch to the unified channel: unknown channel \"unified\". If this is unexpected, sign in with `grok login` and try again.\n");
        process.exitCode = 1;
        return;
      }
      const unified = state("grok-unified-version", "2.0.25");
      out(`Installing Grok ${unified}\n`);
      if (state("grok-switch-finish", "") === "wait") await waitFor("grok-switch-finish");
      write("grok-version", unified);
      write("grok-latest", unified);
      write("grok-channel", "none");
      return;
    }
    if (joined === "login --oauth") {
      recordPid("login");
      process.on("SIGHUP", () => {}); // Exercise hard-stop escalation in a PTY.
      process.on("SIGTERM", () => { fs.appendFileSync(path.join(stateDir, "grok-login-signals.log"), "SIGTERM ignored\n"); });
      out(`Opening your browser to sign in…\n${secret("https://accounts.x.ai/oauth2/auth?client_id=grok-cli&code_challenge=FAKE-SECRET-grok-challenge")}\n`);
      await waitFor("grok-login");
      write(accountFile, "signedIn");
      return out("Signed in.\n");
    }
  }
  err(`agent-runtimes-fake-cli: unsupported ${name} ${joined}\n`);
  process.exitCode = 9;
};

await main();
