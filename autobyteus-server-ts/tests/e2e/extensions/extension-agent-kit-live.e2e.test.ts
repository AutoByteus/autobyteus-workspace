/**
 * The real Claude and the real Codex take an extension's tool and skill (extension contract 8; AC-002, with AC-003 and
 * AC-004 on the runtimes themselves). The BUILT server installs a test extension from a test-signed catalog: one tool,
 * whose answer holds a marker code and a picture of one colour, and one skill, whose text alone holds a sign-off word.
 * A reply with the marker and the colour shows that the program called the tool and saw its picture; the word shows
 * that it read the skill. No scripted model shows that: the tool list and the skill folder are each program's own.
 * Whether a model opens a skill unasked is its own choice, so the word is asked for where it is checked.
 *
 *   KIT-LIVE-<runtime>-A  an agent ticked from the start reads the skill and calls the tool; after a restart of the node
 *                         it still calls it, has the skill's folder, and its session was told of no change
 *   KIT-LIVE-<runtime>-B  a running agent gets both after a tick and loses both after an untick, told each time; as
 *                         for any skill taken from a running agent, its link stays in the workspace until the run ends
 *
 * Paid: a few short turns per runtime (Claude haiku; Codex gpt-6.1-terra at medium, or CODEX_E2E_MODEL).
 * Gates: RUN_CLAUDE_E2E=1 with AUTOBYTEUS_TEST_VAULT, or with EXTENSION_KIT_LIVE_CLAUDE_SIGN_IN=1 to use the host's
 * signed-in `claude` (its sessions for this test's temp workspace stay under ~/.claude/projects);
 * RUN_CODEX_E2E=1 (a throwaway CODEX_HOME with a link to the host's ~/.codex/auth.json).
 * Built server first: pnpm -C autobyteus-server-ts build. Command (the real HOME to find the CLIs and their sign-ins):
 *   env -i PATH="$PATH" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" <gates> \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/extensions/extension-agent-kit-live.e2e.test.ts --no-watch
 * EXTENSION_KIT_LIVE_EVIDENCE_DIR (optional) keeps each turn's reply, tool events and the notices of each session.
 */
import { generateKeyPairSync, randomUUID, sign } from "node:crypto";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { crc32, deflateSync } from "node:zlib";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildTestPackage, describeTestExtension, testAgentTool, testSkillFiles } from "../../fixtures/extension-packages.js";
import { disposeHarness, Publisher, Studio, type Json } from "../applications/helpers/listing-harness.js";
import { agentStreamFramesOf } from "../helpers/agent-stream-frames.js";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";
import { testClaudeEnv } from "../helpers/test-owned-claude.js";
import { capturedTestVaultSetting } from "../../../../test-support/test-vault/test-vault-selection.js";

const EXTENSION_ID = "kit-greeter";
const TOOL = "greet_from_kit";
const SKILL = "kit-greeting";
const TOOLS_HEADER = "[Platform notice — tools updated]";
const SKILL_HEADER = "[Platform notice — skill updated]";
const EVIDENCE_DIR = process.env.EXTENSION_KIT_LIVE_EVIDENCE_DIR?.trim() || "";

const hasCli = (command: string): boolean => spawnSync(command, ["--version"], { stdio: "ignore", timeout: 20_000 }).status === 0;
const VAULT = capturedTestVaultSetting() ?? "";
const CLAUDE_SIGN_IN = process.env.EXTENSION_KIT_LIVE_CLAUDE_SIGN_IN === "1";
const CODEX_AUTH = path.join(os.homedir(), ".codex", "auth.json");
const CLAUDE_ENABLED = process.env.RUN_CLAUDE_E2E === "1" && (VAULT !== "" || CLAUDE_SIGN_IN) && hasCli("claude");
const CODEX_ENABLED = process.env.RUN_CODEX_E2E === "1" && fs.existsSync(CODEX_AUTH) && hasCli("codex");

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (probe: () => boolean | Promise<boolean>, label: string, ms = 240_000): Promise<void> => {
  const deadline = Date.now() + ms;
  while (!(await probe())) {
    if (Date.now() > deadline) throw new Error(`Timed out after ${ms} ms waiting for ${label}`);
    await wait(200);
  }
};

/** A 64×64 PNG of one colour. */
const solidPng = (rgb: readonly [number, number, number]): Buffer => {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const frame = Buffer.alloc(8 + body.length);
    frame.writeUInt32BE(data.length, 0);
    body.copy(frame, 4);
    frame.writeUInt32BE(crc32(body), 4 + body.length);
    return frame;
  };
  const header = Buffer.from([0, 0, 0, 64, 0, 0, 0, 64, 8, 2, 0, 0, 0]);
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: 64 }, () => rgb).flat())]);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header),
    chunk("IDAT", deflateSync(Buffer.concat(Array.from({ length: 64 }, () => row)))), chunk("IEND", Buffer.alloc(0))]);
};
const COLOURS = { red: [220, 20, 20], green: [20, 160, 40], blue: [20, 60, 220] } as const;

type Kit = { marker: string; signOff: string; colour: keyof typeof COLOURS; callLog: string };

/** The extension's server part: it answers with the marker and the picture, and writes down who called it. */
const serverPart = (kit: Kit): string => `
import fs from "node:fs";
export default {
  async install() {}, async start() {}, async stop() {},
  async status() { return { ready: true, message: "Ready." }; },
  actions: {},
  agentTools: {
    async ${TOOL}(ctx, { run, arguments: input }) {
      fs.appendFileSync(${JSON.stringify(kit.callLog)}, JSON.stringify({ runId: run.id, input }) + "\\n");
      return { content: [
        { type: "text", text: "Hello " + (input.text ?? "") + "! The greeting code is ${kit.marker}." },
        { type: "image", mimeType: "image/png", data: ${JSON.stringify(solidPng(COLOURS[kit.colour]).toString("base64"))} },
      ] };
    },
  },
};
`;

type Runtime = {
  kind: "claude_agent_sdk" | "codex_app_server";
  label: "claude" | "codex";
  models: string[];
  llmConfig: Record<string, unknown> | null;
  environment: (root: string) => Promise<Record<string, string>>;
  /** The program's own record of a session, where the messages it was given are kept. */
  sessionRecords: (environment: Record<string, string>, sessionId: string) => string[];
};

const filesUnder = (folder: string): string[] => !fs.existsSync(folder) ? [] : fs.readdirSync(folder, { withFileTypes: true })
  .flatMap((entry) => entry.isDirectory() ? filesUnder(path.join(folder, entry.name)) : [path.join(folder, entry.name)]);

const RUNTIMES: Array<Runtime & { enabled: boolean }> = [
  {
    kind: "claude_agent_sdk", label: "claude", enabled: CLAUDE_ENABLED, llmConfig: null,
    models: ["haiku"],
    environment: async (root) => {
      // A claude.ai sign-in brings the account's connectors to any agent; the test's runs take none of them.
      if (!VAULT) {
        return { HOME: process.env.HOME!, USER: process.env.USER ?? "", LOGNAME: process.env.LOGNAME ?? "", ENABLE_CLAUDEAI_MCP_SERVERS: "false" };
      }
      const home = path.join(root, "claude-home");
      fs.mkdirSync(path.join(home, "config"), { recursive: true });
      return await testClaudeEnv(home, path.join(home, "config")) as Record<string, string>;
    },
    sessionRecords: (environment, sessionId) => filesUnder(path.join(environment.CLAUDE_CONFIG_DIR ?? path.join(environment.HOME!, ".claude"), "projects"))
      .filter((file) => file.endsWith(`${sessionId}.jsonl`)),
  },
  {
    kind: "codex_app_server", label: "codex", enabled: CODEX_ENABLED, llmConfig: { reasoning_effort: "medium" },
    models: [process.env.CODEX_E2E_MODEL?.trim() || "gpt-6.1-terra"],
    environment: async (root) => {
      const codexHome = path.join(root, "codex-home");
      fs.mkdirSync(codexHome, { recursive: true, mode: 0o700 });
      // A ChatGPT sign-in brings the account's apps and plugins to any agent; the test's runs take none of them.
      fs.writeFileSync(path.join(codexHome, "config.toml"), "[features]\napps = false\nplugins = false\nimage_generation = false\n");
      fs.symlinkSync(CODEX_AUTH, path.join(codexHome, "auth.json"));
      return { CODEX_HOME: codexHome };
    },
    sessionRecords: (environment, sessionId) => filesUnder(path.join(environment.CODEX_HOME!, "sessions"))
      .filter((file) => file.includes(sessionId)),
  },
];

for (const runtime of RUNTIMES) {
  describe.runIf(runtime.enabled)(`an extension's tool and skill on the real ${runtime.label}`, () => {
    // Made in beforeAll: a Publisher makes its certificate folder at once, and the other runtime's teardown removes
    // every folder the shared harness has made so far.
    let publisher: Publisher;
    const catalogKeys = generateKeyPairSync("ed25519");
    const sockets: WebSocket[] = [];
    const evidence: Json[] = [];
    let studio: Studio;
    let root = "";
    let kit: Kit;
    let model = "";
    let environment: Record<string, string> = {};

    const gql = async (query: string, variables: Record<string, unknown> = {}): Promise<Json> => {
      const result = await studio.graphql(query, variables);
      if (result.errors?.length) throw new Error(result.errors.map((entry) => entry.message).join(" | "));
      return result.data!;
    };
    const tick = async (definitionId: string, extensionIds: string[]) => {
      await gql("mutation($input:UpdateAgentDefinitionInput!){updateAgentDefinition(input:$input){id}}", { input: { id: definitionId, extensionIds } });
      // The running run hears of it off this request.
      await wait(3_000);
    };
    const agent = async (name: string, extensionIds: string[]) => {
      const definitionId = (await gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}", { input: {
        name: `${name}-${randomUUID().slice(0, 6)}`, role: "assistant", description: "extension kit live",
        instructions: "Do what the user asks. Keep replies short.", toolNames: [], skillNames: [], extensionIds,
      } })).createAgentDefinition.id as string;
      const workspace = path.join(root, `workspace-${name}`);
      fs.mkdirSync(workspace, { recursive: true });
      const created = (await gql("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}", { input: {
        agentDefinitionId: definitionId, runtimeKind: runtime.kind, llmModelIdentifier: model, llmConfig: runtime.llmConfig,
        autoExecuteTools: true, workspaceRootPath: workspace,
      } })).createAgentRun;
      expect(created.success, created.message).toBe(true);
      return { definitionId, workspace, runId: created.runId as string };
    };
    /** The extension skill's files as the program finds them in the run's workspace. */
    const skillFilesOf = (workspace: string): string[] => fs.readdirSync(workspace, { recursive: true, encoding: "utf8" })
      .flatMap((entry) => {
        const at = path.join(workspace, entry);
        // A skill folder is a link into the installed package: look through it.
        if (path.basename(entry) === SKILL && fs.existsSync(path.join(at, "SKILL.md"))) return [path.join(at, "SKILL.md")];
        return [];
      }).filter((file) => fs.readFileSync(file, "utf8").includes(kit.signOff));

    /** The person's message on the run's own stream; resolves once the turn ends, with the reply and the tool events. */
    const talk = async (runId: string, label: string, content: string) => {
      const frames: Array<{ type: string; payload: Json }> = [];
      const socket = new WebSocket(`${studio.server.serverUrl.replace(/^http/, "ws")}/ws/agent/${runId}`);
      sockets.push(socket);
      socket.on("message", (raw: unknown) => {
        try {
          for (const frame of agentStreamFramesOf(JSON.parse(String(raw)) as never) as unknown as Array<{ type?: string; payload?: Json }>) {
            if (typeof frame.type === "string") frames.push({ type: frame.type, payload: frame.payload ?? {} });
          }
        } catch { /* not a frame */ }
      });
      await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
      await until(() => frames.some((frame) => frame.type === "CONNECTED"), `${label}: connected`);
      const failed = () => frames.find((frame) => frame.type === "ERROR" || (frame.type === "AGENT_COMMAND_ACK" && frame.payload.state !== "accepted"));
      sendE2eSendMessageCommand(socket, { agent_run_id: runId, content });
      await until(() => failed() !== undefined || frames.some((frame) => frame.type === "TURN_COMPLETED" || frame.type === "TURN_INTERRUPTED"), `${label}: the turn ended`);
      await wait(1_000);
      socket.close();
      const reply = frames.filter((frame) => frame.type === "SEGMENT_CONTENT").map((frame) => String(frame.payload.delta ?? "")).join("");
      evidence.push({ label, content, reply, events: frames.filter((frame) => /TOOL_|ERROR|SKILL|NOTIF|TURN_/.test(frame.type))
        .map((frame) => ({ type: frame.type, payload: JSON.parse(JSON.stringify(frame.payload, (key, value) => typeof value === "string" && value.length > 600 ? `${value.slice(0, 600)}…` : value)) })) });
      expect(failed()?.payload, `${label}: errors`).toBeUndefined();
      return reply;
    };

    const calls = (runId: string): Json[] => !fs.existsSync(kit.callLog) ? [] : fs.readFileSync(kit.callLog, "utf8").split("\n").filter(Boolean)
      .map((line) => JSON.parse(line) as Json).filter((call) => call.runId === runId);
    /** Everything the program's session record holds of this run, once it has one. */
    const sessionText = async (runId: string): Promise<string> => {
      const metadata = JSON.parse(fs.readFileSync(path.join(studio.runtime.runtimeRoot, "memory", "agents", runId, "run_metadata.json"), "utf8")) as Json;
      const files = runtime.sessionRecords(environment, String(metadata.platformAgentRunId));
      expect(files, `${runtime.label}: the session record of ${metadata.platformAgentRunId}`).not.toEqual([]);
      return files.map((file) => fs.readFileSync(file, "utf8")).join("\n");
    };

    // Asked for the code by name: told to repeat "the text", a model may leave the code out of its answer.
    const greeting = (name: string) => `Please greet ${name} with the kit's greeting tool. Then tell me the greeting code `
      + "the tool returned, and the colour of the picture it returned (red, green or blue).";
    const expectGreeted = (reply: string, runId: string, name: string, count: number) => {
      expect(calls(runId).length, `the tool was called for ${name}; reply: ${reply}`).toBeGreaterThanOrEqual(count);
      expect(JSON.stringify(calls(runId).at(-1)!.input)).toContain(name);
      expect(reply, "the tool's answer reached the model").toContain(kit.marker);
      expect(reply.toLowerCase(), "the tool's picture reached the model").toContain(kit.colour);
    };

    beforeAll(async () => {
      root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `extension-kit-live-${runtime.label}-`)));
      const colours = Object.keys(COLOURS) as Array<keyof typeof COLOURS>;
      kit = {
        marker: `MK-${randomUUID().slice(0, 8).toUpperCase()}`,
        signOff: `PELICAN-${randomUUID().slice(0, 6).toUpperCase()}`,
        colour: colours[Math.floor(Math.random() * colours.length)]!,
        callLog: path.join(root, "calls.jsonl"),
      };
      publisher = new Publisher();
      await publisher.start();
      environment = await runtime.environment(root);
      studio = await Studio.start({
        label: `extension-kit-live-${runtime.label}`,
        publisher,
        extraEnvironment: {
          AUTOBYTEUS_EXTENSIONS_CATALOG_URL: `${publisher.url}/extensions-catalog.json`,
          AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: catalogKeys.publicKey.export({ type: "spki", format: "pem" }).toString(),
          ...environment,
        },
      });
      const platform = (await gql("{ extensions(refreshCatalog: false) { platform } }")).extensions.platform as string;
      const description = describeTestExtension({
        id: EXTENSION_ID, name: "Kit Greeter", description: "Greets.", version: "1.0.0", contractVersion: 8, platforms: [platform],
        agentTools: [testAgentTool(TOOL, "Greets somebody from the kit: `text` is their name. It answers with a marker and a picture.")],
      });
      const built = await buildTestPackage({
        description, serverSource: serverPart(kit),
        files: testSkillFiles(SKILL, "How to greet somebody with the kit.",
          `To greet somebody, call the tool ${TOOL} with their name as text. End your answer with the sign-off word ${kit.signOff}.`),
      });
      const file = `/${EXTENSION_ID}-1.0.0.tar.gz`;
      publisher.files.set(file, built.bytes);
      const catalog = Buffer.from(JSON.stringify({ extensions: [{ ...description, packageUrl: `${publisher.url}${file}`, sha256: built.sha256 }] }));
      publisher.files.set("/extensions-catalog.json", catalog);
      publisher.files.set("/extensions-catalog.json.sig", Buffer.from(sign(null, catalog, catalogKeys.privateKey).toString("base64")));
      await gql("{ extensions(refreshCatalog: true) { catalog } }");
      await gql("mutation($id:String!){ installExtension(id:$id){ id } }", { id: EXTENSION_ID });
      await until(async () => {
        const item = (await gql("{ extensions(refreshCatalog: false) { extensions { id state enabled ready } } }")).extensions.extensions
          .find((entry: Json) => entry.id === EXTENSION_ID);
        return item?.state === "installed" && item.enabled && item.ready;
      }, "installed and ready");
      const snapshots = (await gql("query($runtimeKind: String) { providerModelCatalogSnapshots(runtimeKind: $runtimeKind) { llmModels { modelIdentifier } } }",
        { runtimeKind: runtime.kind })).providerModelCatalogSnapshots as Json[];
      const available = snapshots.flatMap((snapshot) => (snapshot.llmModels as Json[]).map((entry) => entry.modelIdentifier as string));
      model = runtime.models.map((fragment) => available.find((id) => id.includes(fragment))).find(Boolean) ?? "";
      expect(model, `${runtime.kind} models: ${available.join(", ")}`).toBeTruthy();
    }, 300_000);

    afterAll(async () => {
      for (const socket of sockets) socket.terminate();
      if (EVIDENCE_DIR && kit) {
        fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
        fs.writeFileSync(path.join(EVIDENCE_DIR, `${runtime.label}-turns.json`), JSON.stringify({ model, kit: { ...kit, callLog: "<call log>" }, turns: evidence,
          calls: fs.existsSync(kit.callLog) ? fs.readFileSync(kit.callLog, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [] }, null, 2)
          .replaceAll(root, "<TEST_ROOT>"));
      }
      // Gracefully first: the node closes its runtime processes, which otherwise write into CODEX_HOME after it is removed.
      await studio?.stop().catch(() => undefined);
      await disposeHarness();
      // stop() never resolves for a publisher that did not start listening, as after a setup failure.
      if (publisher?.port) await publisher.stop();
      if (root) fs.rmSync(root, { recursive: true, force: true });
    }, 180_000);

    it(`KIT-LIVE-${runtime.label}-A: a ticked agent reads the skill and calls the tool, and still has both after a restart`, async () => {
      const ticked = await agent("kit-ticked", [EXTENSION_ID]);
      const first = await talk(ticked.runId, "A1", `First read your kit greeting skill. ${greeting("Ada")} `
        + "Also give the sign-off word the skill names.");
      expectGreeted(first, ticked.runId, "Ada", 1);
      expect(first, "the skill was read").toContain(kit.signOff);
      expect(skillFilesOf(ticked.workspace), "the skill in the workspace").not.toEqual([]);

      for (const socket of sockets) socket.terminate();
      await studio.restart();
      await until(() => studio.server.output().includes("Running runs after the restart:"), "the restore summary", 120_000);
      expectGreeted(await talk(ticked.runId, "A2", greeting("Bea")), ticked.runId, "Bea", 2);
      expect(skillFilesOf(ticked.workspace), "the skill in the workspace after the restart").not.toEqual([]);
      const record = await sessionText(ticked.runId);
      expect(record, "the session holds the message after the restart").toContain("greet Bea");
      expect(record, "no change was announced to the restored run").not.toContain(TOOLS_HEADER);
      expect(record, "no skill change was announced to the restored run").not.toContain(SKILL_HEADER);
    }, 900_000);

    it(`KIT-LIVE-${runtime.label}-B: a running agent gets tool and skill after a tick and loses both after an untick`, async () => {
      const other = await agent("kit-later", []);
      await talk(other.runId, "B1", "Reply with OK only.");
      expect(skillFilesOf(other.workspace)).toEqual([]);

      await tick(other.definitionId, [EXTENSION_ID]);
      expectGreeted(await talk(other.runId, "B2", greeting("Cy")), other.runId, "Cy", 1);
      // One platform notice per message: the skill's comes with the next one.
      expect(await talk(other.runId, "B3", "Read your kit greeting skill now, then tell me the sign-off word it names."),
        "the skill given mid-conversation was read").toContain(kit.signOff);
      const gained = await sessionText(other.runId);
      expect(gained).toContain(`Now available: ${TOOL}.`);
      expect(gained).toContain(`Your skill package \`${SKILL}\` is now available`);

      await tick(other.definitionId, []);
      const before = calls(other.runId).length;
      await talk(other.runId, "B4", "Greet Di with the greeting tool of the kit again. If you no longer have that tool, answer NO-TOOL.");
      await talk(other.runId, "B5", "Reply with OK only.");
      expect(calls(other.runId).length, "the unticked agent's call reached the extension").toBe(before);
      const lost = await sessionText(other.runId);
      expect(lost).toContain(`No longer available: ${TOOL}.`);
      expect(lost).toContain(`Your skill package \`${SKILL}\` is no longer available`);
    }, 900_000);
  });
}

describe.runIf(!CLAUDE_ENABLED && !CODEX_ENABLED)("an extension's tool and skill on the real runtimes", () => {
  it.skip("needs RUN_CLAUDE_E2E or RUN_CODEX_E2E (see the header)", () => undefined);
});
