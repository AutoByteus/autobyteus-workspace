import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { once } from "node:events";
import { expect, it } from "vitest";
import { liveServer } from "../../helpers/session-restore-server.js";

// Build the server first. RUN_CODEX_PROVIDER_RESTORE=loopback for an entirely local rehearsal.
// 'sign-in' is separate: TESTING.md private HOME with only a .codex/auth.json login link.
// The OLD turn is always local and synthetic. Only the single post-restart answer can use a subscription.
const mode = process.env.RUN_CODEX_PROVIDER_RESTORE;
const model = "gpt-6.1-terra";
const oldProvider = "autobyteus_key_disposable";

it.runIf(mode === "loopback" || mode === "sign-in")("continues a keyed Codex conversation through one work-journal handover", async () => {
  const calls: string[] = [];
  const server = createServer((req, res) => {
    console.log("loopback", req.method, req.url?.split("?")[0]);
    if (req.method !== "POST") return res.writeHead(426).end();
    req.resume().on("end", () => {
      if (!req.url?.endsWith("/responses")) return res.writeHead(404).end();
      calls.push(req.url);
      const id = "resp_" + calls.length;
      const item = { type: "message", id: "msg_" + calls.length, role: "assistant", status: "completed",
        content: [{ type: "output_text", text: calls.length === 1 ? "OK" : "PLUM", annotations: [] }] };
      res.writeHead(200, { "content-type": "text/event-stream" });
      for (const event of [{ type: "response.created", response: { id } },
        { type: "response.output_item.added", output_index: 0, item: { ...item, status: "in_progress", content: [] } },
        { type: "response.output_text.delta", item_id: item.id, output_index: 0, content_index: 0, delta: item.content[0]!.text },
        { type: "response.output_item.done", output_index: 0, item },
        { type: "response.completed", response: { id, usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 } } }]) {
        res.write("event: " + event.type + "\ndata: " + JSON.stringify(event) + "\n\n");
      }
      res.end();
    });
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = "http://127.0.0.1:" + (server.address() as { port: number }).port;
  const live = liveServer("keyed-codex", async root => {
    const home = path.join(root, "home");
    const codex = path.join(home, ".codex");
    await fs.mkdir(codex, { recursive: true, mode: 0o700 });
    await fs.writeFile(path.join(codex, "auth.json"), JSON.stringify({ auth_mode: "apikey", OPENAI_API_KEY: "sk-synthetic" }));
    await fs.writeFile(path.join(codex, "config.toml"), [
      'model_provider = "' + oldProvider + '"', 'openai_base_url = "' + url + '/fallback/v1"',
      "[model_providers." + oldProvider + "]", 'name = "AutoByteus"', 'base_url = "' + url + '/old/v1"',
      'experimental_bearer_token = "fixture-pass"', 'wire_api = "responses"', "",
    ].join("\n"));
    return { HOME: home, CODEX_HOME: codex };
  });
  try {
    await live.setUp();
    const { runId, dir } = await live.createRun("codex_app_server", model, "orchard", { reasoning_effort: "medium" }, false);
    const seed = await live.talk(runId, "Remember the codeword PLUM. Reply only OK.", "on key");
    expect(seed.text).toContain("OK");
    const old = (await live.metadata(dir())).platformAgentRunId;
    expect(old).toBeTruthy();
    await live.terminate(runId);
    await live.stop();
    const home = path.join(live.runtimeRoot, "home");
    const codex = path.join(home, ".codex");
    const sessions = path.join(codex, "sessions");
    const file = (await fs.readdir(sessions, { recursive: true })).find(name => name.includes(old));
    expect(file).toBeTruthy();
    const first = (await fs.readFile(path.join(sessions, file!), "utf8")).split("\n")[0]!;
    expect(JSON.parse(first).payload.model_provider).toBe(oldProvider);
    expect(calls).toEqual(["/old/v1/responses"]);
    // No edits to the saved run or thread. Only the launch account changes.
    const real = mode === "sign-in";
    await fs.writeFile(path.join(codex, "config.toml"), real ? "" : 'openai_base_url = "' + url + '/direct/v1"\n');
    if (real) {
      await fs.unlink(path.join(codex, "auth.json"));
      await fs.symlink(path.join(os.homedir(), ".codex", "auth.json"), path.join(codex, "auth.json"));
      const status = execFileSync("/bin/sh", ["-c", "codex login status 2>&1"], {
        encoding: "utf8", env: { PATH: process.env.PATH, HOME: home, CODEX_HOME: codex }, cwd: home,
      });
      expect(/logged in using chatgpt/i.test(status), "requires a ChatGPT login, not an API key").toBe(true);
    }
    await live.launch();
    const answer = await live.talk(runId, "Read only this run’s previous work journal from the hand-over notice with cat. Reply only with the earlier codeword.", "after restart");
    const fresh = await live.metadata(dir());
    expect(fresh.platformAgentRunId).toBeTruthy();
    expect(fresh.platformAgentRunId).not.toBe(old);
    expect(fresh.llmModelIdentifier).toContain(model);
    const key = "session_renewal:" + runId + ":" + old;
    expect(live.completeSegments(dir()).map(s => s.boundary_key)).toEqual([key]);
    expect(live.renewalMarkers(dir())).toHaveLength(1);
    expect(live.active(dir())[0]).toMatchObject({ sender_id: "system.runtime_handover", correlation_id: key,
      content: "The saved Codex App Server session of this run was no longer available, so a new session continues from the work journal." });
    expect(calls).toEqual(real ? ["/old/v1/responses"] : ["/old/v1/responses", "/direct/v1/responses"]);
    expect(answer.text).toContain("PLUM");
    console.log({ oldProvider, mode, model, changedThread: true, renewalMarkers: 1, oldProviderCallsAfterRestart: 0, answerContains: "PLUM" });
    await live.terminate(runId);
  } finally {
    server.close();
    server.closeAllConnections();
    await live.tearDown();
  }
}, 420_000);
