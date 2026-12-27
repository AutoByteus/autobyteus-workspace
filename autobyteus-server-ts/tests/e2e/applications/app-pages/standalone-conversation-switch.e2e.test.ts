/**
 * Standalone app conversation (autobyteus-844 AC-012). Scripted Codex limit, AGY echo; no login or provider.
 * The run and its knowledge folders lie in the application's own memory in the host's data folder
 * (autobyteus-978 UC-012, AC-001).
 * After pnpm -C autobyteus-server-ts build, under env -i with PATH, scratch HOME and TMPDIR:
 * pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-pages/standalone-conversation-switch.e2e.test.ts --no-watch
 */
import { fork } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { expect, it } from "vitest";
import {
  buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID,
} from "../../../fixtures/application-configuration/build-package.mjs";

const server = path.resolve(import.meta.dirname, "../../../..");
const fixture = (file: string) => path.join(server, "tests", "fixtures", file);
const entry = path.join(server, "dist", "index.js");
const codex = { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-e2e" };
const agy = { runtimeKind: "antigravity_cli", llmModelIdentifier: "gemini-3.8-flash-low" };

it.skipIf(process.platform === "win32" || !fs.existsSync(entry))(
  "standalone: a failed turn switches to another runtime and continues exactly once", async () => {
    const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "standalone-switch-")));
    try {
      const appDataDir = path.join(root, "data");
      const home = path.join(root, "home");
      fs.mkdirSync(home);
      fs.mkdirSync(appDataDir);
      fs.writeFileSync(path.join(appDataDir, ".env"), "APP_ENV=test\n");
      const state = path.join(root, "codex.json");
      fs.writeFileSync(state, JSON.stringify({ mode: "limit" }));
      const reset = new Date(Math.ceil((Date.now() + 3_600_000) / 60_000) * 60_000).toISOString();
      const { packageRoot } = buildConfigurationProbePackage({
        destination: path.join(root, "package"), agent: true, runtimeKind: codex.runtimeKind, model: codex.llmModelIdentifier,
      });
      const config = { packageRoot, localApplicationId: CONFIGURATION_PROBE_APPLICATION_ID, appDataDir, host: "127.0.0.1", port: 0 };
      const script = path.join(root, "host.mjs");
      fs.writeFileSync(script, `import { startStandaloneApplicationHost } from ${JSON.stringify(pathToFileURL(entry).href)};
        const host = await startStandaloneApplicationHost(${JSON.stringify(config)});
        process.on("message", async () => { await host.close(); process.exit(0); });
        process.send(host.url);`);
      const child = fork(script, [], {
        cwd: server, silent: true, execArgv: [],
        env: {
          PATH: process.env.PATH, HOME: home, TMPDIR: root, APP_ENV: "test", AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "",
          OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: "http://127.0.0.1:9",
          CODEX_APP_SERVER_COMMAND: fixture("codex-usage-limit-app-server.mjs"),
          CODEX_FAKE_MODEL: codex.llmModelIdentifier, CODEX_FAKE_STATE: state, CODEX_FAKE_RESET_AT: reset,
          ANTIGRAVITY_CLI_COMMAND: fixture("agy-failure-cli.mjs"), AGY_FAKE_CASE: "interrupt_resend",
        },
      });
      child.stdout!.resume();
      child.stderr!.resume();
      try {
        const [url] = await Promise.race([
          once(child, "message", { signal: AbortSignal.timeout(240_000) }),
          once(child, "exit").then(([code]) => { throw new Error("Host exited before ready: " + code); }),
        ]);
        const request = async (route: string, body?: unknown) => {
          const response = await fetch(url + "/_autobyteus/" + route, body === undefined ? {} : {
            method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
          });
          const answer = await response.json();
          expect(response.status, JSON.stringify(answer)).toBe(200);
          return answer;
        };
        const { result } = await request("backend/queries/launchProbeAgentRun", {
          input: { launchRequestId: "standalone-switch", text: "First request" },
        });
        const base = "agent-conversations/" + encodeURIComponent(result.bindingId);
        const page = () => request(base + "?version=2");
        const poll = { interval: 250, timeout: 60_000 };
        await expect.poll(async () => (await page()).entries.at(-1)?.kind, poll).toBe("TURN_FAILURE");
        const failed = await page();
        expect(failed.model).toMatchObject(codex);
        const { turnId, failure } = failed.entries[1];
        expect(failure).toMatchObject({ usageLimit: true, continuable: true, resetsAt: reset });
        const openedAt = Date.now();
        const options = await request(base + "/switch-options?turn=" + encodeURIComponent(turnId));
        const elapsedMs = Date.now() - openedAt;
        console.info("V31 standalone picker", { elapsedMs, suggested: options.suggested });
        expect(elapsedMs, "standalone does not wait through the Studio window").toBeLessThan(20_000);
        expect(options.suggested).toEqual({ ...agy, llmConfig: null });
        expect(options.models).toContainEqual(expect.objectContaining(agy));
        expect(options.models).not.toContainEqual(expect.objectContaining(codex));
        expect(await request(base + "/model", { from: codex, to: { ...agy, llmConfig: null }, turnId }))
          .toEqual({ outcome: "SWITCHED", reason: null });
        expect(await request(base + "/reopen", {})).toMatchObject({ status: "ATTACHED" });
        expect(await request(base + "/continue", { turnId })).toMatchObject({ outcome: "ACCEPTED" });
        expect(await request(base + "/continue", { turnId })).toMatchObject({ outcome: "ALREADY_CONTINUED" });
        await expect.poll(page, poll).toMatchObject({
          model: agy, working: false,
          entries: [
            { kind: "USER_MESSAGE", text: "First request" },
            { kind: "TURN_FAILURE", failure: { continuable: false } },
            { kind: "NOTICE", notice: "MODEL_CHANGED" },
            { kind: "NOTICE", notice: "CONTINUED", text: "" },
            { kind: "AGENT_TEXT", text: expect.stringMatching(/runtime hand-over[\s\S]*Continue the task where it was left off\./) },
          ],
        });
        const applications = path.join(appDataDir, "applications");
        const folders = fs.readdirSync(applications).filter((folder) => fs.existsSync(path.join(applications, folder, "memory")));
        expect(folders, "one application keeps memory").toHaveLength(1);
        const applicationMemory = path.join(applications, folders[0]!, "memory");
        expect(fs.readdirSync(path.join(applicationMemory, "agents"))).toEqual([result.agentRunId]);
        expect(fs.readdirSync(path.join(applicationMemory, "semantic"))).toHaveLength(1);
        expect(fs.existsSync(path.join(applicationMemory, "semantic-global"))).toBe(true);
        for (const family of ["agents", "semantic"]) {
          const platform = path.join(appDataDir, "memory", family);
          expect(fs.existsSync(platform) ? fs.readdirSync(platform) : [], "nothing of it in platform " + family).toEqual([]);
        }
        const written = fs.readdirSync(appDataDir, { recursive: true, encoding: "utf8" })
          .filter(file => /(?:^|[/\\])(?:switches|proposals)_.*[.]jsonl$/.test(file));
        expect(written, "standalone records neither proposals nor switches").toEqual([]);
      } finally {
        if (child.exitCode === null && child.signalCode === null) {
          const timer = setTimeout(() => child.kill("SIGKILL"), 15_000);
          const exited = once(child, "exit");
          if (child.connected) child.send("close");
          await exited.finally(() => clearTimeout(timer));
        }
      }
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  }, 420_000);
