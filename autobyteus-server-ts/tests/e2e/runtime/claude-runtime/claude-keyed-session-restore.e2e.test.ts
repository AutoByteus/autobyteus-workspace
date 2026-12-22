import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { once } from "node:events";
import { it, expect, vi } from "vitest";
import { startSharingFixture } from "../../helpers/key-vault.js";
import { liveServer } from "../../helpers/session-restore-server.js";
import { startVaultClaude } from "../../../../../test-support/test-vault/vault-claude.mjs";

// RUN_CLAUDE_RESTORE_LOOPBACK=1. Real local CLI and SDK. Both providers answer here, never at Anthropic.
function reply(text: string) {
  const events = [
    { type: "message_start", message: { id: "msg_" + text, type: "message", role: "assistant", content: [],
      model: "claude-haiku-4-5", stop_reason: null, stop_sequence: null, usage: { input_tokens: 7, output_tokens: 0 } } },
    { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
    { type: "content_block_delta", index: 0, delta: { type: "text_delta", text } },
    { type: "content_block_stop", index: 0 },
    { type: "message_delta", delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 1 } },
    { type: "message_stop" },
  ];
  return events.map(event => "event: " + event.type + "\ndata: " + JSON.stringify(event) + "\n\n").join("");
}

it.runIf(process.env.RUN_CLAUDE_RESTORE_LOOPBACK === "1")("restores a keyed Claude session directly without a handover", async () => {
  const cli = execFileSync("which", ["claude"], { encoding: "utf8" }).trim();
  const synthetic = "sk-ant-disposable-fixture";
  const first = createServer((req, res) => {
    req.resume();
    if (req.headers["x-api-key"] !== "fixture-pass") return res.writeHead(401).end();
    res.writeHead(200, { "content-type": "text/event-stream" }).end(reply("APRICOT"));
  });
  first.listen(0, "127.0.0.1");
  await once(first, "listening");
  const base = "http://127.0.0.1:" + (first.address() as { port: number }).port;
  const live = liveServer("keyed-claude", async root => {
    const home = path.join(root, "home");
    const config = path.join(home, "claude");
    await fs.mkdir(config, { recursive: true });
    const launcher = path.join(root, "bin", "claude");
    // Only seed the historical session: reproduce a relay pass in the CLI's x-api-key slot.
    await fs.writeFile(launcher, '#!/bin/sh\nexport ANTHROPIC_API_KEY=fixture-pass\nexec "' + cli + '" "$@"\n', { mode: 0o700 });
    return { HOME: home, CLAUDE_CONFIG_DIR: config, CLAUDE_CODE_EXECUTABLE_PATH: launcher,
      ANTHROPIC_BASE_URL: base, CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1" };
  });
  let sharing: Awaited<ReturnType<typeof startSharingFixture>> | undefined;
  let provider: Awaited<ReturnType<typeof startVaultClaude>> | undefined;
  try {
    await live.setUp();
    const model = await live.pickModel("claude_agent_sdk", ["haiku"]);
    const { runId, dir } = await live.createRun("claude_agent_sdk", model, "orchard");
    expect((await live.talk(runId, "Reply APRICOT.", "key")).text).toContain("APRICOT");
    const saved = (await live.metadata(dir())).platformAgentRunId;
    expect(saved).toBeTruthy();
    await live.terminate(runId);
    await live.stop();

    const home = path.join(live.runtimeRoot, "home");
    sharing = await startSharingFixture({ "provider.anthropic.api-key": synthetic });
    vi.stubEnv("HOME", sharing.home);
    provider = await startVaultClaude(sharing.address, home, path.join(home, "claude"));
    const real = globalThis.fetch;
    let history = false;
    vi.stubGlobal("fetch", async (input: string | URL | Request, init?: RequestInit) => {
      if (!String(input).startsWith("https://api.anthropic.com/")) return real(input, init);
      if (new Headers(init?.headers).get("x-api-key") !== synthetic) throw Error("wrong test credential");
      const body = await new Response(init?.body).text();
      if (body.includes("APRICOT") && body.includes("PLUM")) history = true;
      return new Response(reply("PLUM"), { headers: { "content-type": "text/event-stream" } });
    });
    await live.launch({ ...provider.env, CLAUDE_CODE_EXECUTABLE_PATH: cli });
    expect((await live.talk(runId, "Reply PLUM.", "direct")).text).toContain("PLUM");
    expect(history).toBe(true);
    expect((await live.metadata(dir())).platformAgentRunId).toBe(saved);
    expect(live.renewalMarkers(dir())).toHaveLength(0);
    expect(live.completeSegments(dir())).toHaveLength(0);
    await live.terminate(runId);
    for (const entry of await fs.readdir(home, { recursive: true, withFileTypes: true })) {
      if (entry.isFile()) expect((await fs.readFile(path.join(entry.parentPath, entry.name))).includes(synthetic)).toBe(false);
    }
    console.log("Claude: keyed turn APRICOT; direct PLUM; prior history present, same session, 0 renewals, no key in home");
  } finally {
    first.close();
    first.closeAllConnections();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    await Promise.all([live.tearDown(), provider?.stop(), sharing?.close()]);
  }
}, 300_000);
