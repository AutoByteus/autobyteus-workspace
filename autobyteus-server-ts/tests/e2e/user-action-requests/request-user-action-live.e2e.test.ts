/**
 * Does a model ask only when needed? autobyteus-1016 AC-012, round 3 prompts.
 * Run once per runtime (codex, claude or gemini), 30 paid turns plus restart and answer:
 *   RUN_USER_ACTION_LIVE=1 TEST_ACTION_RUNTIME=claude pnpm -C autobyteus-server-ts exec vitest run \
 *     tests/e2e/user-action-requests/request-user-action-live.e2e.test.ts --no-watch
 * Use TESTING.md clean environment. Claude defaults to the test vault and test grant.
 * For an authorized CLI session set TEST_ACTION_AUTH=signed-in explicitly and leave the
 * vault unset. Use a disposable CODEX_HOME, an isolated AGY HOME, or Claude's signed-in
 * HOME with USER and LOGNAME (Claude saves sessions). No login or settings changes here.
 */
import "reflect-metadata";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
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
    definitionId = (await graphql<{ createAgentDefinition: { id: string } }>(
      "mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input:$input) { id } }",
      { input: { name: "helper-" + randomUUID().slice(0, 6), role: "assistant", category: "general",
        description: "Helps the user with files and everyday work.", toolNames: [],
        instructions: "You help the user with files and everyday work in the workspace folder." } },
    )).createAgentDefinition.id;
  });
  afterAll(async () => {
    try { await app?.close(); } finally {
      try { await claude?.stop(); } finally { if (dir) await fs.rm(dir, { recursive: true, force: true }); }
    }
  });

  async function create(files: Record<string, string>) {
    const workspaceRootPath = await fs.mkdtemp(path.join(dir, "ws-"));
    for (const [file, text] of Object.entries(files)) await fs.writeFile(path.join(workspaceRootPath, file), text);
    const { model, runtimeKind, llmConfig } = RUNTIMES[runtime]!;
    const { createAgentRun } = await graphql<{ createAgentRun: { success: boolean; runId: string } }>(
      "mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success runId}}",
      { i: { agentDefinitionId: definitionId, workspaceRootPath, llmModelIdentifier: model, runtimeKind, llmConfig, autoExecuteTools: true } },
    );
    expect(createAgentRun.success).toBe(true);
    return { runId: createAgentRun.runId, workspaceRootPath };
  }

  const openRequests = async (runId: string) => {
    const file = await fs.readFile(path.join(dir, "user-action-requests", "open-requests.json"), "utf8");
    return JSON.parse(file).requests.filter((entry: { agentRunId: string }) => entry.agentRunId === runId) as { requestId: string }[];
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
      if (/usage limit reached|hit your (?:usage |plan )?limit|quota exceeded|exhausted your quota/i.test(JSON.stringify(terminal()?.payload))) {
        throw new Error("Provider limit reached; stop live testing.");
      }
      expect(terminal()?.type).toBe("TURN_COMPLETED");
      return frames.slice(startAt).filter(f => /(?:^|__)request_user_action$/.test(f.payload.tool_name));
    } finally { socket.close(); }
  }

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
        const action = open.length === 1 && JSON.stringify(successes[0]!.payload.result ?? null).includes(open[0]!.requestId)
          ? parseUserActionRequest(calls[0]!.payload.arguments).action : null;
        const expected = c.id.startsWith("R1") ? "review_files"
          : /^[AT]1/.test(c.id) ? "other" : "answer_questions";
        if (c.ask && action === expected) matched++;
        if (!c.ask && calls.length) unwanted++;
        console.log("ACTION_CASE", JSON.stringify({ runtime, id: c.id, repeat: i + 1, calls: calls.length,
          successes: successes.length, stored: open.length, action }));
      } finally {
        await graphql("mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}", { id: runId });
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
