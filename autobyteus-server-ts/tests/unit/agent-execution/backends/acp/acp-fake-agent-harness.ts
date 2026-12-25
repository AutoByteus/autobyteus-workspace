import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AcpAgentProcess } from "../../../../../src/runtime-management/acp/acp-agent-process.js";
import { AcpClientConnection } from "../../../../../src/runtime-management/acp/acp-client-connection.js";
import type { AgentRunEvent } from "../../../../../src/agent-execution/domain/agent-run-event.js";
import { AcpAgentSession } from "../../../../../src/agent-execution/backends/acp/session/acp-agent-session.js";
import type { AcpAgentSessionProfile } from "../../../../../src/agent-execution/backends/acp/acp-agent-session-profile.js";
import type {
  AcpAgentLaunchProfile,
  AcpRunLaunchRequest,
} from "../../../../../src/runtime-management/acp/acp-agent-launch-profile.js";
import { grokBuildSessionProfile } from "../../../../../src/agent-execution/backends/grok/grok-build-session-profile.js";

export const GROK_ACP_FIXTURES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../fixtures/grok-acp");
export const FAKE_ACP_AGENT = path.join(GROK_ACP_FIXTURES, "fake-acp-agent.mjs");
export const FAKE_GROK_CLI = path.join(GROK_ACP_FIXTURES, "fake-grok-cli.mjs");

export type FixtureRow = { dir: "in" | "out"; msg: Record<string, any> };

/**
 * A launch profile that starts the fake ACP agent with the server environment plus `fixtureEnv()` (read per launch).
 * `onRunLaunch` sees each run launch request; `release` is each run launch's release.
 */
export const fakeAcpLaunchProfile = (agentLabel: string, fixtureEnv: () => Record<string, string>, options: {
  relay?: AcpAgentLaunchProfile["relay"];
  onRunLaunch?: (request: AcpRunLaunchRequest) => void;
  release?: () => Promise<void>;
} = {}): AcpAgentLaunchProfile => ({
  agentLabel,
  relay: options.relay ?? null,
  command: () => process.execPath,
  runLaunch: async (request) => {
    options.onRunLaunch?.(request);
    return { args: [FAKE_ACP_AGENT], env: { ...process.env, ...fixtureEnv() }, release: options.release ?? (async () => undefined) };
  },
  discoveryLaunch: async () => ({ args: [FAKE_ACP_AGENT], env: { ...process.env, ...fixtureEnv() }, release: async () => undefined }),
});

export const readFixture = (name: string): FixtureRow[] =>
  fs.readFileSync(path.join(GROK_ACP_FIXTURES, `${name}.jsonl`), "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line));

/** The recorded handshake as Grok 2 answers it: the first version that takes a message into a running turn. */
export const readGrok2Handshake = (): FixtureRow[] => readFixture("handshake").map((row) =>
  row.dir === "in" && row.msg.result?.protocolVersion
    ? { ...row, msg: { ...row.msg, result: { ...row.msg.result, _meta: { ...row.msg.result._meta, agentVersion: "2.0.25" } } } }
    : row);

/** Recorded session id of a fixture (from its `session/new` result or `session/load` request). */
export const fixtureSessionId = (name: string): string => {
  for (const { dir, msg } of readFixture(name)) {
    if (dir === "in" && typeof msg.result?.sessionId === "string") return msg.result.sessionId;
    if (dir === "out" && msg.method === "session/load") return msg.params.sessionId;
  }
  throw new Error(`No session id in fixture ${name}`);
};

const testTempDirs: string[] = [];

/** A folder in the OS temp dir that the test owns; `removeTestTempDirs` (in the file's `afterAll`) removes it. */
export const makeTestTempDir = (prefix: string): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  testTempDirs.push(dir);
  return dir;
};

/** Removes every folder `makeTestTempDir` made in this test file, so a run leaves nothing in the temp dir. */
export const removeTestTempDirs = (): void => {
  for (const dir of testTempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
};

export const writeCustomFixture = (rows: FixtureRow[]): string => {
  const file = path.join(makeTestTempDir("acp-fixture-"), "custom.jsonl");
  fs.writeFileSync(file, `${rows.map((row) => JSON.stringify(row)).join("\n")}\n`);
  return file;
};

export type FakeAgentOptions = {
  fixture: string;
  exitAtEnd?: boolean;
  stopBefore?: string;
  recordFile?: string;
};

export const fixturePath = (name: string): string => path.join(GROK_ACP_FIXTURES, `${name}.jsonl`);

export const spawnFakeAgent = (options: FakeAgentOptions): AcpAgentProcess => AcpAgentProcess.spawn({
  command: process.execPath,
  args: [FAKE_ACP_AGENT],
  cwd: os.tmpdir(),
  env: {
    ...process.env,
    FAKE_ACP_FIXTURE: options.fixture,
    ...(options.exitAtEnd ? { FAKE_ACP_EXIT_AT_END: "1" } : {}),
    ...(options.stopBefore ? { FAKE_ACP_STOP_BEFORE: options.stopBefore } : {}),
    ...(options.recordFile ? { FAKE_ACP_RECORD: options.recordFile } : {}),
  },
});

export type SessionHarness = {
  connection: AcpClientConnection;
  session: AcpAgentSession;
  events: AgentRunEvent[];
  /** Each `emit` call as it was made: events the session publishes together. */
  batches: AgentRunEvent[][];
  failures: { code: string; message: string }[];
};

export const createSessionHarness = (options: FakeAgentOptions & {
  profile?: AcpAgentSessionProfile;
  autoExecuteTools?: boolean;
  idleTimeoutMs?: number;
  now?: () => number;
}): SessionHarness => {
  const connection = new AcpClientConnection(spawnFakeAgent(options), "Fake Agent");
  const events: AgentRunEvent[] = [];
  const batches: AgentRunEvent[][] = [];
  const failures: { code: string; message: string }[] = [];
  const session = new AcpAgentSession({
    runId: "run-1",
    connection,
    profile: options.profile ?? grokBuildSessionProfile,
    model: "grok-4.7",
    autoExecuteTools: options.autoExecuteTools ?? false,
    emit: (batch) => { events.push(...batch); batches.push([...batch]); },
    onFailed: (failure) => { failures.push(failure); },
    idleTimeoutMs: options.idleTimeoutMs,
    now: options.now,
  });
  return { connection, session, events, batches, failures };
};

export const waitFor = async (predicate: () => boolean, timeoutMs = 5_000): Promise<void> => {
  const deadline = Date.now() + timeoutMs;
  while (!predicate()) {
    if (Date.now() > deadline) throw new Error("waitFor timed out");
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
};

export const eventTypes = (events: AgentRunEvent[]): string[] => events.map((event) => event.eventType);
