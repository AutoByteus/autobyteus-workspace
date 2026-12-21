import path from "node:path";
import { GROK_RELEASE_CHANNELS, grokChannelOf, readNewerGrokChannel } from "../grok/grok-release-channels.js";
import { RuntimeKind } from "../runtime-kind-enum.js";
import type { AgentRuntimeKind } from "../agent-runtimes/agent-runtime-types.js";
import { DEEPSEEK_HARNESS_NPM_PACKAGE } from "../deepseek-harness/deepseek-harness-identity.js";

/** The commands node installs keep, in page order; each is a store folder name and a shim name. */
export const NODE_INSTALL_COMMANDS = ["codex", "claude", "agy", "grok", "dsh"] as const;
export type NodeInstallCommand = (typeof NODE_INSTALL_COMMANDS)[number];

type HomeScriptChannel = Readonly<{ latest: string; installer: string; program: string }>;
type HomeScriptSource = Readonly<{
  kind: "homeScript";
  channels: Readonly<Record<string, HomeScriptChannel>>;
  firstChannel: string;
  channelOf(text: string): string;
  readNewerChannel(channel: string, ownLatest: string, fetchText: (url: string) => Promise<string>):
    Promise<{ channel: string; version: string } | null>;
  binDir: string;
  environment(home: string): Record<string, string>;
}>;

export type RuntimeInstallSource =
  | Readonly<{ kind: "npm"; packageName: string }>
  | Readonly<{ kind: "script"; url: string }>
  | HomeScriptSource;

/**
 * The install facts of one command (C-5). `entry` is relative to the version folder; a `node` runner runs it with the
 * private Node, a `native` one runs it directly. `nodeEngine`: the package's Node engine range (npm `engines.node`),
 * which the private Node's pin must satisfy.
 */
export type AgentRuntimeInstallEntry = Readonly<{
  command: NodeInstallCommand;
  runtimeKind: AgentRuntimeKind;
  source: RuntimeInstallSource;
  entry: string;
  earlierEntry?: string;
  runner: "node" | "native";
  /** The vendor's switch that turns its own self-update off, exported by the shim. */
  selfUpdateSwitch: Readonly<{ name: string; value: string }> | null;
  nodeEngine: string | null;
}>;

export const AGENT_RUNTIME_INSTALL_CATALOG: readonly AgentRuntimeInstallEntry[] = [
  {
    command: "codex",
    runtimeKind: RuntimeKind.CODEX_APP_SERVER,
    source: { kind: "npm", packageName: "@openai/codex" },
    entry: "node_modules/@openai/codex/bin/codex.js",
    runner: "node",
    selfUpdateSwitch: null,
    nodeEngine: ">=16",
  },
  {
    command: "claude",
    runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
    source: { kind: "npm", packageName: "@anthropic-ai/claude-code" },
    entry: "node_modules/@anthropic-ai/claude-code/bin/claude.exe",
    runner: "native",
    selfUpdateSwitch: { name: "DISABLE_AUTOUPDATER", value: "1" },
    nodeEngine: ">=18.0.0",
  },
  {
    command: "agy",
    runtimeKind: RuntimeKind.ANTIGRAVITY_CLI,
    source: { kind: "script", url: "https://antigravity.google/cli/install.sh" },
    entry: "agy",
    runner: "native",
    selfUpdateSwitch: { name: "AGY_CLI_DISABLE_AUTO_UPDATE", value: "true" },
    nodeEngine: null,
  },
  {
    command: "grok",
    runtimeKind: RuntimeKind.GROK_BUILD,
    source: {
      kind: "homeScript",
      channels: GROK_RELEASE_CHANNELS,
      firstChannel: "unified",
      channelOf: grokChannelOf,
      readNewerChannel: readNewerGrokChannel,
      binDir: ".grok/bin",
      environment: (home) => ({
        GROK_HOME: path.join(home, ".grok"),
        GROK_BIN_DIR: path.join(home, ".grok/bin"),
        GROK_CHANNEL: "stable",
        GROK_DEPLOYMENT_KEY: "",
      }),
    },
    entry: "grok",
    earlierEntry: "node_modules/@xai-official/grok/bin/grok-native",
    runner: "native",
    selfUpdateSwitch: { name: "GROK_DISABLE_AUTOUPDATER", value: "1" },
    nodeEngine: null,
  },
  {
    command: "dsh",
    runtimeKind: RuntimeKind.DEEPSEEK_HARNESS,
    source: { kind: "npm", packageName: DEEPSEEK_HARNESS_NPM_PACKAGE },
    entry: "node_modules/@deepseek-ai/dsh/lib/bin.js",
    runner: "node",
    selfUpdateSwitch: null,
    nodeEngine: "^24.22.3 || >=26.13.1",
  },
];

export const installEntryOfCommand = (command: NodeInstallCommand): AgentRuntimeInstallEntry =>
  AGENT_RUNTIME_INSTALL_CATALOG.find((entry) => entry.command === command)!;

export const installEntryOfKind = (runtimeKind: AgentRuntimeKind): AgentRuntimeInstallEntry => {
  const entry = AGENT_RUNTIME_INSTALL_CATALOG.find((candidate) => candidate.runtimeKind === runtimeKind);
  if (!entry) throw new Error(`No node install for agent runtime '${runtimeKind}'.`);
  return entry;
};
