import { setTimeout as pause } from "node:timers/promises";
import WebSocket from "ws";
import { expect } from "vitest";
import { startGrokLocalModel } from "../../support/grok-local-model.js";
import { agentStreamFramesOf, contentTextOf, waitConnected, type AgentStreamFrame } from "./agent-stream-frames.js";
import { sendE2eSendMessageCommand } from "./websocket-command-helpers.js";

const store = "/home/autobyteus/data/agent-runtimes";
type Row = Record<string, any>;
type Context = {
  docker: (...args: string[]) => Promise<string>;
  container: string;
  data: (query: string, variables?: Row) => Promise<any>;
  until: <T>(check: () => T | null | undefined | false | Promise<T | null | undefined | false>, label: string, ms?: number) => Promise<T>;
  row: () => Promise<Row>;
  healthy: () => Promise<unknown>;
  record: (name: string, value: unknown) => Promise<void>;
};

export function grokNodeInstalls({ docker, container, data, until, row, healthy, record }: Context) {
  let model: Awaited<ReturnType<typeof startGrokLocalModel>>;
  let npmVersion = "";
  const volume = container + "-legacy";
  let created = false;
  const exec = (...args: string[]) => docker("exec", container, ...args);
  const localModel = async (host: string) => {
    model = await startGrokLocalModel("invented-node-key");
    return ["-e", "GROK_DISABLE_AUTOUPDATER=1", "-e", "XAI_API_KEY=invented-node-key",
      "-e", "GROK_XAI_API_BASE_URL=" + model.url.replace("127.0.0.1", host)];
  };
  // Copy the actual npm install, not a fake executable. The pre-channel store has no seenImage.
  const seed = async (image: string) => {
    await docker("volume", "create", volume);
    created = true;
    npmVersion = (await docker("run", "--rm", "--name", container + "-seed", "--network", "none",
      "-v", volume + ":/data", "--entrypoint", "/usr/bin/env", image, "-i", "HOME=/root",
      "PATH=/usr/local/bin:/usr/bin:/bin", "sh", "-ec", `
        src=$(npm root -g)/@xai-official/grok
        version=$(node -p "require('$src/package.json').version")
        test -x "$src/bin/grok-native"
        dir=/data/agent-runtimes/grok/$version/node_modules/@xai-official
        mkdir -p "$dir"
        cp -a "$src" "$dir/"
        printf '{"runtimes":{"grok":{"active":{"source":"store","version":"%s"}}}}' "$version" >/data/agent-runtimes/state.json
        echo "$version"`)).trim();
    expect(npmVersion).toMatch(/^1\.\d+\.\d+$/);
    return volume + ":/home/autobyteus/data";
  };
  const dispose = async () => {
    await model?.close();
    if (created) await docker("volume", "rm", volume);
  };
  const version = async () => (await exec("env", "-i", "HOME=/root", "PATH=/usr/local/bin:/usr/bin:/bin",
    "sh", "-ec", store + "/bin/grok --version 2>&1")).trim();
  const files = () => exec("sh", "-ec", "cd /root/.grok && sha256sum ab344-marker config.toml version.json");
  const marker = async () => {
    await exec("sh", "-ec", `cd /root/.grok
      # Pre-existing 1.x home. Otherwise "grok models" itself migrates the
      # marketplace setting on first use, independently of any install.
      printf '[marketplace]\ndefault_skills_installs_purged = true\n# synthetic test configuration\n' > config.toml
      echo '{"version":"1.0.100","stable_version":"1.0.100","checked_at":"2026-01-01T00:00:00Z"}' > version.json`);
    return files();
  };
  const checked = async (channel: string) => {
    const current = await until(async () => {
      const r = await row();
      return r.operation?.state !== "RUNNING" && r.updates.state !== "CHECKING"
        && r.updates.channel === channel && r.updates.latestVersion ? r : null;
    }, "Grok " + channel);
    const output = await version();
    console.info("GROK_NODE", output, JSON.stringify(current));
    expect(output.match(/\d+\.\d+\.\d+/)?.[0]).toBe(current.installedVersion);
    if (channel === "unified") {
      expect(output).toMatch(/\[unified\]$/);
      expect(current.updates).toMatchObject({ state: "UP_TO_DATE", newerChannel: null });
    } else {
      expect(current.updates.newerChannel).toMatchObject({ channel: "unified", switchCommand: null });
    }
    return current;
  };
  const action = async (field: string, channel: string, expected: string) => {
    await data('mutation { ' + field + '(runtimeKind:"grok_build") }');
    const done = await until(async () => {
      const r = await row();
      return r.operation && r.operation.state !== "RUNNING" ? r : null;
    }, field, 360000);
    expect(done.operation).toMatchObject({ state: "SUCCEEDED", error: null });
    expect(done.installedVersion).toBe(expected);
    return checked(channel);
  };
  const restartStable = async (expected: string) => {
    await docker("restart", "-t", "60", container);
    await healthy();
    await data("mutation { checkAgentRuntimes }");
    const stable = await checked("stable");
    expect(stable.installedVersion).toBe(expected);
    return stable;
  };
  const back = async (expected: string) => {
    await action("useAgentRuntimePreviousVersion", "stable", expected);
    return restartStable(expected);
  };
  const switchTo = async (from: Row) => {
    const current = await action("switchAgentRuntimeChannel", "unified", from.updates.newerChannel.version);
    expect(current.previousVersion).toBe(from.installedVersion);
    return current;
  };
  const agent = async (url: string, whileRunning: () => Promise<void>, stable = false) => {
    const original = await files();
    const root = (await exec("mktemp", "-d")).trim();
    const id = (await data("mutation($input: CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
      { input: { name: "NodeToolCheck", instructions: "Node instruction", role: "assistant", category: "runtime-e2e",
        description: "Local Grok fixture", toolNames: ["list_available_agents"] } })).createAgentDefinition.id;
    const run = (await data("mutation($input: CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}",
      { input: { agentDefinitionId: id, workspaceRootPath: root, llmModelIdentifier: "grok-4.7", autoExecuteTools: true,
        runtimeKind: "grok_build" } })).createAgentRun;
    expect(run.success, run.message).toBe(true);
    const socket = new WebSocket(url.replace("http:", "ws:") + "/ws/agent/" + run.runId);
    const frames: AgentStreamFrame[] = [];
    socket.on("message", raw => frames.push(...agentStreamFramesOf(JSON.parse(String(raw)))));
    try {
      await waitConnected(frames);
      model.steps.push(stable
        ? { name: "use_tool", args: { tool_name: "autobyteus_agent_tools__list_available_agents", tool_input: {} } }
        : { name: "CallMcpTool", args: { server: "autobyteus_agent_tools", toolName: "list_available_agents", arguments: {} } }, "NODE ANSWER");
      sendE2eSendMessageCommand(socket, { agent_run_id: run.runId, content: "Check agents" });
      await until(() => frames.some(f => ["TURN_COMPLETED", "TURN_FAILED", "ERROR"].includes(f.type)), "Grok reply", 90000);
      expect(frames.map(f => f.type)).toContain("TURN_COMPLETED");
      expect(model.requests).toHaveLength(2);
      expect(JSON.stringify(model.requests[0])).toContain("Node instruction");
      const start = frames.find(f => f.type === "TOOL_EXECUTION_STARTED" && f.payload.tool_name === "list_available_agents");
      expect(start).toBeDefined();
      expect(frames.some(f => f.type === "TOOL_EXECUTION_SUCCEEDED" && f.payload.invocation_id === start!.payload.invocation_id)).toBe(true);
      expect(contentTextOf(frames)).toContain("NODE ANSWER");
      const afterTurn = await files();
      expect(afterTurn).toBe(original);
      console.info("GROK_AGENT", stable ? "stable" : "unified", "tool+answer", "sign-in and settings unchanged");
      await whileRunning();
    } finally {
      socket.close();
      await data("mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}", { id: run.runId });
    }
  };
  const nativeImage = async (url: string) => {
    await data("mutation { checkAgentRuntimes }");
    const base = await checked("unified");
    expect(base.installedVersion).toMatch(/^2\./);
    expect(base.previousVersion).toBe(npmVersion || null);
    if (!npmVersion) return;
    const before = await files();
    const old = await back(npmVersion);
    const switched = await switchTo(old);
    const returned = await back(npmVersion);
    expect(returned.updates.state).toBe("UPDATE_AVAILABLE");
    const automatic = (enabled: boolean) => data("mutation { setAutomaticUpdates(kind: AGENT_RUNTIME, enabled: "
      + enabled + ") { automaticUpdates { agentRuntimes } } }");
    expect(await files()).toBe(before);
    await agent(url, async () => {
      for (const field of ["updateAgentRuntime", "switchAgentRuntimeChannel"]) {
        await expect(data('mutation { ' + field + '(runtimeKind:"grok_build") }')).rejects.toThrow("AGENT_RUNTIME_AGENTS_RUNNING");
      }
      await automatic(true);
      await pause(75000); // longer than one pass
      expect((await row()).installedVersion).toBe(npmVersion);
    }, true);
    await until(async () => (await row()).installedVersion === returned.updates.latestVersion, "automatic stable update", 420000);
    await automatic(false);
    const updated = await checked("stable");
    expect(updated.operation).toMatchObject({ kind: "UPDATE", state: "SUCCEEDED" });
    expect(updated.previousVersion).toBe(npmVersion);
    const final = await back(npmVersion);
    expect(final.skippedVersion.version).toBe(updated.installedVersion);
    expect(await files()).toBe(before);
    await record("NI-recreate", { base, old, switched, returned, updated, final });
  };
  return { localModel, seed, dispose, marker, version, files, checked, switchTo, back, agent, nativeImage };
}
