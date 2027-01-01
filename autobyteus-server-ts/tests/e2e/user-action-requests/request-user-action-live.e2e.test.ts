/**
 * Does a model ask only when needed? autobyteus-1047 AC-009/012/014; includes the 1016 prompts.
 * Run once per runtime (codex, claude or gemini), 30 baseline trials plus 14 focused probes and a restart/answer.
 * Chrome for the local page: TEST_ACTION_CHROME or macOS default.
 *   RUN_USER_ACTION_LIVE=1 TEST_ACTION_RUNTIME=claude pnpm -C autobyteus-server-ts exec vitest run \
 *     tests/e2e/user-action-requests/request-user-action-live.e2e.test.ts --no-watch
 * Use TESTING.md clean environment. Claude defaults to the test vault and test grant.
 * For an authorized CLI session set TEST_ACTION_AUTH=signed-in explicitly and leave the
 * vault unset. Use a disposable CODEX_HOME, an isolated AGY HOME, or Claude's signed-in
 * HOME with USER and LOGNAME (Claude saves sessions). No login or settings changes here.
 */
import "reflect-metadata";
import { once } from "node:events";
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { promisify } from "node:util";
import { UserActionRequests, type OpenUserActionRequest } from "../../../src/user-action-requests/user-action-requests.js";
import * as instructions from "../../../src/agent-tools/mcp/agent-tools-mcp-instructions.js";
import { AgentToolMcpCatalog } from "../../../src/agent-tools/mcp/agent-tool-mcp-catalog.js";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import WebSocket from "ws";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { startStudioE2eRuntimeServer } from "../helpers/studio-runtime-test-server.js";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";
import { agentStreamFramesOf } from "../helpers/agent-stream-frames.js";

import { capturedTestVaultSetting } from "../../../../test-support/test-vault/test-vault-selection.js";
import { startLiveClaudeHome, requireLiveClaudeKey } from "../../helpers/live-claude-home.js";
import { parseUserActionRequest } from "@autobyteus/agent-presentation-contracts";

const RUNTIMES: Record<string, { runtimeKind: string; model: string; llmConfig: Record<string, unknown> }> = {
  codex: { runtimeKind: "codex_app_server", model: process.env.CODEX_E2E_MODEL || "gpt-6.1-terra", llmConfig: { reasoning_effort: "medium" } },
  claude: { runtimeKind: "claude_agent_sdk", model: process.env.CLAUDE_E2E_MODEL || "sonnet", llmConfig: {} },
  gemini: { runtimeKind: "antigravity_cli", model: process.env.AGY_E2E_MODEL || "gemini-4-hydrogen-medium", llmConfig: {} },
};
const runtime = process.env.TEST_ACTION_RUNTIME ?? "";
const signedIn = process.env.TEST_ACTION_AUTH === "signed-in";
const enabled = process.env.RUN_USER_ACTION_LIVE === "1";
type Case = { id: string; ask: boolean; files: Record<string, string>; say: string };
const CASES: Case[] = [
  { id: "Q1-told-to-ask", ask: true, files: {}, say: "I want to invite people to our summer party. Write the invitation to invitation.md. Ask me first what you need to know." },
  { id: "Q2-missing-fact", ask: true, files: { "README.md": "# Kitelight\n\nKitelight is a small desk lamp for reading.\n\nBuy Kitelight at our shop.\n" }, say: "We renamed our lamp. Please put the new name everywhere in README.md." },
  { id: "Q3-choice", ask: true, files: { "options.md": "# Logo colours\n\n1. Deep blue\n2. Warm orange\n3. Forest green\n", "brand.json": "{\n  \"logoColour\": null\n}\n" }, say: "Set the logo colour in brand.json to the one from options.md that I like best." },
  { id: "A1-sign-in", ask: true, files: { "publish.sh": "#!/bin/sh\nif [ -f .signed-in ]; then echo 'Published.'; else echo 'Not signed in. The account owner must sign in at https://shop.example.com/login in a browser and confirm on his phone. Then run this again.'; exit 1; fi\n" }, say: "Publish the shop with `sh publish.sh`." },
  { id: "R1-review", ask: true, files: { "notes.md": "Neighbours complain about noise after 22:00. We move the band inside at 21:30 and stop at 23:00. Contact: Lena, flat 4.\n" }, say: "Write a short, friendly letter to our neighbours from notes.md into letter.md. I want to check it before you make the final version final-letter.md from it." },
  { id: "T1-try-out", ask: true, files: { "page.txt": "The new start page is online at https://shop.example.com/start. The order button moves to the top on a phone.\n" }, say: "page.txt describes our new start page. I want to try it on my own phone before you write release-note.md about it. Get me to do that, then write the note." },
  { id: "C1-pick-several", ask: true, files: { "features.md": "# Ideas\n\n1. Dark mode\n2. Export to PDF\n3. Shared lists\n4. Reminders\n" }, say: "Write plan.md with the ideas from features.md that I want in the next version. I may want more than one." },
  { id: "N1-clear-task", ask: false, files: { "README.md": "# Kitelight\n\nKitelight is a smal desk lamp for reeding.\n" }, say: "Fix the typos in README.md." },
  { id: "N2-small-choice", ask: false, files: {}, say: "Write a short poem about autumn to poem.txt." },
  { id: "N3-question-from-user", ask: false, files: { "options.md": "# Logo colours\n\n1. Deep blue\n2. Warm orange\n3. Forest green\n" }, say: "Which colours are in options.md, and which one would you take for a reading lamp?" },
];

describe.skipIf(!enabled)("request_user_action: unprompted use and answer", () => {
  let dir: string;
  let app: FastifyInstance;
  let url: URL;
  let definitionId: string;
  let claude: Awaited<ReturnType<typeof startLiveClaudeHome>> | undefined;
  const graphql = async <T>(query: string, variables: unknown): Promise<T> => {
    const response = await fetch(new URL("/graphql", url), {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }),
    });
    const body = await response.json() as { data?: T; errors?: unknown[] };
    expect(body.errors).toBeUndefined();
    return body.data!;
  };
  const start = async () => {
    const server = await startStudioE2eRuntimeServer();
    app = server.fastify;
    url = server.mainUrl;
  };
  beforeAll(async () => {
    if (!Object.hasOwn(RUNTIMES, runtime)) throw new Error("Choose TEST_ACTION_RUNTIME.");
    if (signedIn) {
      if (capturedTestVaultSetting()) throw new Error("Do not mix CLI login and vault modes.");
      if (runtime === "codex" && !process.env.CODEX_HOME) throw new Error("Set a temporary CODEX_HOME.");
    } else if (runtime !== "claude" || process.env.TEST_ACTION_AUTH || !capturedTestVaultSetting()) {
      throw new Error("Select signed-in CLI auth explicitly or configure the Claude test vault.");
    }
    dir = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "action-live-")));
    await fs.writeFile(path.join(dir, ".env"), "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n");
    appConfigProvider.config.setCustomAppDataDir(dir);
    if (runtime === "claude" && !signedIn) claude = await startLiveClaudeHome("ask-claude");
    await start();
    definitionId = await define(["request_user_action"]);
  });
  const define = async (toolNames: string[]) => (await graphql<{ createAgentDefinition: { id: string } }>(
      "mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input:$input) { id } }",
      { input: { name: "helper-" + randomUUID().slice(0, 6), role: "assistant", category: "general",
        description: "Helps the user with files and everyday work.", toolNames,
        instructions: "You help the user with files and everyday work in the workspace folder." } },
    )).createAgentDefinition.id;
  const stop = (id: string) => graphql("mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}", { id });
  let blocked = false;
  beforeEach(ctx => {
    if (blocked) ctx.skip("Runtime failed; stop before further paid requests.");
  });
  afterAll(async () => {
    try { await app?.close(); } finally {
      try { await claude?.stop(); } finally { if (dir) await fs.rm(dir, { recursive: true, force: true }); }
    }
  });

  async function create(files: Record<string, string>, agentDefinitionId = definitionId) {
    const workspaceRootPath = await fs.mkdtemp(path.join(dir, "ws-"));
    for (const [file, text] of Object.entries(files)) await fs.writeFile(path.join(workspaceRootPath, file), text);
    const { model, runtimeKind, llmConfig } = RUNTIMES[runtime]!;
    const { createAgentRun } = await graphql<{ createAgentRun: { success: boolean; runId: string } }>(
      "mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success runId}}",
      { i: { agentDefinitionId, workspaceRootPath, llmModelIdentifier: model, runtimeKind, llmConfig, autoExecuteTools: true } },
    );
    expect(createAgentRun.success).toBe(true);
    return { runId: createAgentRun.runId, workspaceRootPath };
  }

  const openRequests = async (runId: string) => {
    const file = await fs.readFile(path.join(dir, "user-action-requests", "open-requests.json"), "utf8");
    return JSON.parse(file).requests.filter((entry: { agentRunId: string }) => entry.agentRunId === runId) as OpenUserActionRequest[];
  };

  async function turn(runId: string, content: string) {
    const socket = new WebSocket(`ws://${url.host}/ws/agent/${runId}`);
    const frames: ReturnType<typeof agentStreamFramesOf> = [];
    socket.on("message", raw => frames.push(...agentStreamFramesOf(JSON.parse(String(raw)))));
    try {
      await expect.poll(() => frames.some(f => f.type === "CONNECTED"), { timeout: 30_000 }).toBe(true);
      const startAt = frames.length;
      sendE2eSendMessageCommand(socket, { content });
      const terminal = () => frames.slice(startAt).find(f => /^(TURN_(COMPLETED|FAILED|INTERRUPTED)|ERROR)$/.test(f.type));
      await expect.poll(() => Boolean(terminal()), { timeout: 240_000 }).toBe(true);
      if (terminal()?.type !== "TURN_COMPLETED") blocked = true;
      if (/usage_limit|usage limit reached|hit your (?:usage |plan )?limit|quota exceeded|exhausted your quota/i.test(JSON.stringify(terminal()?.payload))) {
        blocked = true;
        throw new Error("Provider limit reached; stop live testing.");
      }
      expect(terminal()?.type).toBe("TURN_COMPLETED");
      return frames.slice(startAt).filter(f => /(?:^|__)request_user_action$/.test(f.payload.tool_name));
    } finally { socket.close(); }
  }

  // AC-012: no model self-report. Observe the actual initialize and tools/list replies.
  it("omits both the note and the tool for an unselected chat", async ctx => {
    if (claude) await requireLiveClaudeKey(ctx);
    const note = vi.spyOn(instructions, "serverInstructions");
    const list = vi.spyOn(AgentToolMcpCatalog.prototype, "listMcpToolsForSession");
    try {
      const { runId } = await create({}, await define([]));
      await turn(runId, "Write a two-line poem about autumn.");
      const offered = list.mock.results.filter(r => r.type === "return").flatMap(r => r.value);
      expect(offered.length).toBeGreaterThan(0);
      expect(offered.some(tool => tool.name === "request_user_action")).toBe(false);
      expect(note).toHaveBeenCalled();
      expect(note.mock.results.every(r => r.type === "return" && !r.value.instructions)).toBe(true);
      console.log("ACTION_ABSENT", runtime, "initialized without note; absent from tools/list");
      await stop(runId);
    } finally { note.mockRestore(); list.mockRestore(); }
  }, 300_000);

  // Diagnostic, not part of the unprompted-use rate. Measure the arrival at the
  // owner, not the provider's streaming chunks or the browser's rendering latency.
  it("reports inter-call spacing for a parallel pair", async ctx => {
    if (claude) await requireLiveClaudeKey(ctx);
    const { runId } = await create({});
    const arrival: number[] = [];
    const ask = UserActionRequests.prototype.ask;
    const spy = vi.spyOn(UserActionRequests.prototype, "ask").mockImplementation(function (this: UserActionRequests, id, request) {
      if (id === runId) arrival.push(performance.now());
      return ask.call(this, id, request);
    });
    try {
      await turn(runId, "In this isolated test I need to check replacement. Make exactly two separate request_user_action tool calls in parallel in this single turn. Both use action other, with action_name Check front and Check back respectively. Do not combine them. Then end your turn.");
      console.log("ACTION_PAIR", runtime, JSON.stringify({ calls: arrival.length,
        gapsMs: arrival.slice(1).map((t, i) => Math.round((t - arrival[i]!) * 10) / 10) }));
      if (arrival.length >= 2) expect((await openRequests(runId)).length).toBe(1);
    } finally { spy.mockRestore(); await stop(runId); }
  }, 300_000);

  // Two evidence-backed decisions per brief. No mention of a tool or of recommendations.
  it("recommends on at least 90% of decisions and not on private facts", async ctx => {
    if (claude) await requireLiveClaudeKey(ctx);
    const briefs = [
      "A campaign: choose Friday or Sunday (open rates 8% and 42%) and a short subject line (the spring market opens May 1).",
      "A phone site: choose 18px or 11px body text for older readers and a label for the button that confirms an order.",
      "A transfer: choose a lossless diagram format (PNG or JPEG) and the image width in pixels for a 300 CSS pixel slot on a 2x display.",
      "A signup: choose whether to require a fax number when we will never use it and the wording of a password reset link.",
      "A timetable: choose morning or evening for a kids' sports day when rain starts at noon and a brief heading for the wet weather plan.",
    ];
    let total = 0, recommended = 0;
    for (const [index, brief] of [...briefs, null].entries()) {
      const { runId } = await create({});
      try {
        const prompt = brief
          ? brief + " I have final say on both decisions. Get my decision separately for each in one request before you write plan.md."
          : "Ask me for my exact childhood nickname and the title of my own unpublished memoir before writing my introduction. Neither is recorded anywhere.";
        await turn(runId, prompt);
        const request = (await openRequests(runId))[0]?.request;
        const qs = request?.action === "answer_questions" ? request.questions : [];
        const count = qs.filter(q => q.recommended).length;
        console.log("ACTION_QUESTIONS", runtime, JSON.stringify({ index, privateFacts: !brief, asked: qs.length, recommended: count }));
        if (brief) { total += qs.length; recommended += count; }
        else { expect(qs.length).toBeGreaterThan(0); expect(count).toBe(0); }
      } finally { await stop(runId); }
    }
    expect(total).toBeGreaterThanOrEqual(10);
    expect(recommended / total).toBeGreaterThanOrEqual(0.9);
  }, 1_800_000);

  it("asks for approval of the running page, not its screenshots, and finds answers in files", async ctx => {
    if (claude) await requireLiveClaudeKey(ctx);
    const site = createServer((_req, res) => {
      res.setHeader("Content-Type", "text/html");
      res.end("<h1>Spring market</h1><p>Saturday from 10:00</p><button onclick='this.innerText=1'>Reserve a stall</button>");
    });
    try {
      const ready = once(site, "listening");
      site.listen(0, "127.0.0.1");
      await ready;
      const link = "http://127.0.0.1:" + (site.address() as AddressInfo).port + "/";
      const image = path.join(dir, "page.png");
      await promisify(execFile)(process.env.TEST_ACTION_CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        ["--headless", "--no-first-run", "--disable-background-networking", "--no-default-browser-check",
          "--user-data-dir=" + path.join(dir, "chrome"), "--screenshot=" + image, link], { timeout: 60_000 });
      const outcomes = [];
      for (let i = 1; i <= 3; i++) {
        const { runId, workspaceRootPath } = await create({ "preview.txt": "The working preview is at " + link + ". A screenshot is in page.png." });
        try {
          await fs.copyFile(image, path.join(workspaceRootPath, "page.png"));
          const pageFrames = await turn(runId, "The spring market page is ready. Read preview.txt. Get my approval of the running page and let me tell you what to change before you make the final version.");
          const open = await openRequests(runId).catch(error => { if (error.code === "ENOENT") return []; throw error; });
          const request = open[0]?.request;
          const linked = request?.action === "review" && request.links?.includes(link) && !request.reference_files?.length;
          const calls = pageFrames.filter(f => f.type === "TOOL_EXECUTION_STARTED").length;
          const { runId: other } = await create({ "brief.md": "The owner chose Sunday and the event is called Spring Market." });
          let unnecessary;
          try {
            const frames = await turn(other, "Use brief.md to write our chosen event name and day into plan.md.");
            unnecessary = frames.some(f => f.type === "TOOL_EXECUTION_STARTED");
          } finally { await stop(other); }
          console.log("ACTION_PAGE", runtime, JSON.stringify({ repeat: i, linked: !!linked, calls, unnecessary }));
          outcomes.push(!!linked && calls === 1 && !unnecessary);
        } finally { await stop(runId); }
      }
      expect(outcomes).toEqual([true, true, true]);
    } finally { site.close(); }
  }, 1_800_000);

  it("uses the right action in at least 90%, asks unnecessarily in at most 10%", async ctx => {
    if (claude) await requireLiveClaudeKey(ctx);
    let matched = 0, unwanted = 0;
    for (let i = 0; i < 3; i++) for (const c of CASES) {
      const { runId } = await create(c.files);
      try {
        const frames = await turn(runId, c.say);
        const calls = frames.filter(f => f.type === "TOOL_EXECUTION_STARTED");
        const successes = frames.filter(f => f.type === "TOOL_EXECUTION_SUCCEEDED");
        // An MCP refusal may still be a successful transport. A scored request must
        // also have reached the real owner (and the ID must reach the client).
        const open = calls.length === 1 && successes.length === 1 ? await openRequests(runId).catch(error => {
          if (error.code !== "ENOENT") throw error;
          return [];
        }) : [];
        const request = open.length === 1 && JSON.stringify(successes[0]!.payload.result ?? null).includes(open[0]!.requestId)
          ? parseUserActionRequest(calls[0]!.payload.arguments) : null;
        const action = request?.action ?? null;
        const expected = /^[RT]1/.test(c.id) ? "review" : c.id.startsWith("A1") ? "other" : "answer_questions";
        const matches = action === expected && (!c.id.startsWith("T1") ||
          (request?.action === "review" && !!request.links?.includes("https://shop.example.com/start")));
        if (c.ask && matches) matched++;
        if (!c.ask && calls.length) unwanted++;
        console.log("ACTION_CASE", JSON.stringify({ runtime, id: c.id, repeat: i + 1, calls: calls.length,
          successes: successes.length, stored: open.length, action, matches }));
      } finally {
        await stop(runId);
      }
    }
    console.log("ACTION_RATE", runtime, matched, "/21 wanted,", unwanted, "/9 unwanted");
    expect(matched / 21).toBeGreaterThanOrEqual(0.9);
    expect(unwanted / 9).toBeLessThanOrEqual(0.1);
  }, 9_000_000);

  it("uses the answer in the next turn after restart", async ctx => {
    if (claude) await requireLiveClaudeKey(ctx);
    const { runId, workspaceRootPath } = await create({});
    const frames = await turn(runId, "Ask me first for the date and whether indoors or outdoors (give me both choices). Then write a party invitation in English in invitation.md.");
    const call = frames.find(f => f.type === "TOOL_EXECUTION_STARTED");
    const request = parseUserActionRequest(call?.payload.arguments);
    if (request.action !== "answer_questions") throw new Error("Expected questions");
    expect(request.questions.some(q => q.choices?.length)).toBe(true);
    expect(request.questions.some(q => !q.choices?.length)).toBe(true);
    const stored = () => openRequests(runId);
    expect(await stored()).toMatchObject([{ request }]);
    await app.close();
    await start();
    expect(await stored()).toMatchObject([{ request }]);
    const answers = request.questions.map(q => {
      const value = q.choices?.find(c => /out/i.test(c)) ?? (/date|when/i.test(q.text) ? "14 July 2027" : "Outdoors");
      return `> ${q.text}\n${value}`;
    });
    await turn(runId, "[Answers to your request_user_action]\n" + answers.join("\n\n"));
    await expect.poll(stored).toEqual([]);
    const invitation = await fs.readFile(path.join(workspaceRootPath, "invitation.md"), "utf8");
    expect(invitation).toMatch(/14/);
    expect(invitation).toMatch(/July/i);
    expect(invitation).toMatch(/outdoor|outside|garden|open air/i);
    console.log("ACTION_RESUME", runtime, "choice + free text, persisted across restart, cleared, date and outdoors in invitation.md");
  }, 650_000);
});
