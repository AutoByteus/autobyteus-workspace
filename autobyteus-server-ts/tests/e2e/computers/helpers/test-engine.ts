/**
 * The test engine of the computers' live suites (autobyteus-770): a Computer Engine virtual machine this test run owns,
 * reached only through the engine's own Docker CLI and socket. Computers never run in Docker Desktop (DEC-009), and these
 * suites never call the host's Docker: every Docker call of a suite goes through `engineDocker`, and a node whose
 * released code calls `docker` from PATH (an upgrade migration) gets `engineDockerShim` first on its PATH.
 *
 * The engine is named by its endpoint, as the role action `start` answers it (C-2):
 * - COMPUTER_LIVE_E2E_DOCKER_HOST: `unix://<absolute socket path>`;
 * - COMPUTER_LIVE_E2E_DOCKER_COMMAND: the engine's own Docker CLI (an absolute path);
 * - COMPUTER_LIVE_E2E_DOCKER_CONFIG (optional): a Docker CLI config folder; a fresh one per suite otherwise.
 * `tests/e2e/computers/helpers/test-engine-host.mjs` installs and starts one from a Computer Engine package and prints
 * these three settings.
 *
 * A built node gets the role from a stand-in provider (`standInEnginePackage`): an extension with `provides:
 * "computer-engine"` whose `start` answers the test engine's endpoint and whose `stop` leaves it running, installed
 * through a test-signed catalog (`TestExtensionCatalog`). The real provider (its install, start, stop, Off, Update and
 * Remove) is proven by `computer-engine-live.e2e.test.ts`.
 *
 * From Computer Engine 2.0.0 the extension brings agents the computer tools and their skill (autobyteus-961), so a
 * suite whose agents call them also names the real package's folder:
 * - COMPUTER_LIVE_E2E_PACKAGE: `<extensions repo>/computer-engine` (as `test-engine-host.mjs --package`).
 * The stand-in then takes that package's declared tools, their handlers (which ask `ctx.computers`) and its skill,
 * and keeps its own lifecycle and actions. An agent gets them by ticking `computer-engine` (`extensionIds`).
 */
import { execFile } from "node:child_process";
import { generateKeyPairSync, sign } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { buildTestPackage, type TestDescription } from "../../../fixtures/extension-packages.js";
import { Publisher, sha256 } from "../../applications/helpers/listing-harness.js";
import { ENGINE_TEST_PLATFORM } from "./engine-test-platform.js";

type Json = Record<string, any>;
const execFileAsync = promisify(execFile);

export type EngineEndpoint = Readonly<{ dockerCommand: string; dockerHost: string; dockerConfig: string }>;

/** Only opted-in suites on a supported host may configure the test engine, even during collection. */
export const testEngineEndpoint = (): EngineEndpoint | null => {
  if (!ENGINE_TEST_PLATFORM || process.env.RUN_COMPUTER_LIVE_E2E !== "1") return null;
  const dockerHost = process.env.COMPUTER_LIVE_E2E_DOCKER_HOST?.trim() ?? "";
  const dockerCommand = process.env.COMPUTER_LIVE_E2E_DOCKER_COMMAND?.trim() ?? "";
  if (!dockerHost.startsWith("unix:///") || !path.isAbsolute(dockerCommand)) return null;
  const configured = process.env.COMPUTER_LIVE_E2E_DOCKER_CONFIG?.trim();
  const dockerConfig = configured && path.isAbsolute(configured)
    ? configured
    : fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "test-engine-docker-config-")));
  return Object.freeze({ dockerCommand, dockerHost, dockerConfig });
};

/** The environment of a call to the engine's CLI: only these settings, never a `DOCKER_*` of this process. */
const engineEnvironment = (engine: EngineEndpoint): NodeJS.ProcessEnv => ({
  PATH: process.env.PATH ?? "/usr/bin:/bin", HOME: process.env.HOME ?? os.tmpdir(),
  DOCKER_HOST: engine.dockerHost, DOCKER_CONFIG: engine.dockerConfig,
});

export type DockerResult = Readonly<{ code: number; stdout: string; stderr: string }>;

/** A `docker` runner for the test engine: exit code and output, never a throw. */
export const engineDocker = (engine: EngineEndpoint) => async (...args: string[]): Promise<DockerResult> => {
  try {
    const { stdout, stderr } = await execFileAsync(engine.dockerCommand, args, { maxBuffer: 64 * 1024 * 1024, env: engineEnvironment(engine) });
    return { code: 0, stdout: String(stdout), stderr: String(stderr) };
  } catch (error: any) {
    return { code: typeof error?.code === "number" ? error.code : 1, stdout: String(error?.stdout ?? ""), stderr: String(error?.stderr ?? "") };
  }
};

/** The command and environment to spawn the engine's CLI yourself (a streamed `docker exec … tar`). */
export const engineSpawn = (engine: EngineEndpoint): Readonly<{ command: string; env: NodeJS.ProcessEnv }> =>
  ({ command: engine.dockerCommand, env: engineEnvironment(engine) });

const quote = (value: string): string => `'${value.replace(/'/g, `'\\''`)}'`;

const writeScript = (folder: string, body: string): string => {
  fs.mkdirSync(folder, { recursive: true });
  const file = path.join(folder, "docker");
  fs.writeFileSync(file, `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  return folder;
};

/** Each call a PATH `docker` received: one line of arguments per call (`<folder>/docker-calls.log`). */
export const dockerCallsOf = (folder: string): string[] => {
  const file = path.join(folder, "docker-calls.log");
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8").split("\n").filter(Boolean) : [];
};

/**
 * A folder holding a `docker` that runs the test engine's CLI (for released code that calls `docker` from PATH, such
 * as the upgrade migrations): put it first on the node's PATH. Each call is recorded (`dockerCallsOf`).
 */
export const engineDockerShim = (engine: EngineEndpoint, folder: string): string => writeScript(folder, [
  `printf '%s\\n' "$*" >> ${quote(path.join(folder, "docker-calls.log"))}`,
  `DOCKER_HOST=${quote(engine.dockerHost)} DOCKER_CONFIG=${quote(engine.dockerConfig)} exec ${quote(engine.dockerCommand)} "$@"`,
].join("\n"));

/**
 * A folder holding a `docker` that records each call and answers as a host without a Docker daemon would (exit 1): put
 * first on a node's PATH, it shows that the node never calls the host's Docker (autobyteus-770 REQ-006, AC-005).
 */
export const recordingDockerShim = (folder: string): string => writeScript(folder, [
  `printf '%s\\n' "$*" >> ${quote(path.join(folder, "docker-calls.log"))}`,
  `echo "Cannot connect to the Docker daemon (a test's recording docker)" >&2`,
  "exit 1",
].join("\n"));

/** A folder holding a `docker` that records each call and never answers (a Docker Desktop that hangs). */
export const hangingDockerShim = (folder: string): string => writeScript(folder, [
  `printf '%s\\n' "$*" >> ${quote(path.join(folder, "docker-calls.log"))}`,
  "exec sleep 600",
].join("\n"));

export const COMPUTER_ENGINE_ID = "computer-engine";

/** The real Computer Engine package folder (COMPUTER_LIVE_E2E_PACKAGE), or `null` when it is not named. */
export const computerEnginePackageFolder = (): string | null => {
  const folder = process.env.COMPUTER_LIVE_E2E_PACKAGE?.trim() ?? "";
  return path.isAbsolute(folder) && fs.existsSync(path.join(folder, "extension.json")) ? folder : null;
};

/**
 * The stand-in provider's server part: `start` answers the test engine's endpoint; nothing starts or stops a machine.
 * With `agentPart`, the agent tools are the real package's (`server/engine.mjs`).
 */
const standInServerPart = (engine: EngineEndpoint, agentPart: boolean): string => `
${agentPart ? 'import real from "./engine.mjs";' : ""}
export default {
  async install(ctx) { ctx.log("install: a stand-in for the Computer Engine (the test engine)"); },
  async start() {},
  async status() { return { ready: true, message: "Stand-in: the test engine" }; },
  async stop() {},
  actions: {
    async start() { return ${JSON.stringify({ dockerCommand: engine.dockerCommand, dockerHost: engine.dockerHost, dockerConfig: engine.dockerConfig })}; },
    async stop() { return {}; },
  },
  ${agentPart ? "agentTools: real.agentTools," : ""}
};
`;

/** The stand-in's description; with the real package's folder it declares that package's tools at its contract. */
export const standInEngineDescription = (platform: string, packageFolder?: string): TestDescription => {
  const real = packageFolder
    ? JSON.parse(fs.readFileSync(path.join(packageFolder, "extension.json"), "utf8")) as TestDescription
    : null;
  return {
    id: COMPUTER_ENGINE_ID, name: "Computer Engine (test stand-in)", description: "Answers the test engine's endpoint.",
    version: "1.0.0", contractVersion: real?.contractVersion ?? 4, offeredOn: "every-node", platforms: [platform],
    provides: "computer-engine", ...(real ? { agentTools: real.agentTools } : {}),
  };
};

/** The real package's files the stand-in takes: its server module (for its tool handlers) and its skills. */
const agentPartFiles = (packageFolder: string): Record<string, string> => {
  const read = (name: string) => fs.readFileSync(path.join(packageFolder, name), "utf8");
  const skills = fs.readdirSync(path.join(packageFolder, "skills"), { recursive: true, encoding: "utf8" })
    .map((name) => path.join("skills", name))
    .filter((name) => fs.statSync(path.join(packageFolder, name)).isFile());
  return { "server/engine.mjs": read("server/index.mjs"), ...Object.fromEntries(skills.map((name) => [name, read(name)])) };
};

/** The stand-in provider's package for `platform`. */
export const standInEnginePackage = (engine: EngineEndpoint, platform: string, packageFolder?: string) =>
  buildTestPackage({
    description: standInEngineDescription(platform, packageFolder),
    serverSource: standInServerPart(engine, packageFolder !== undefined),
    ...(packageFolder ? { files: agentPartFiles(packageFolder) } : {}),
  });

/**
 * The stand-in placed as an installed, turned-on extension in a node's data folder, for an in-process node whose
 * computer engine role is mocked: what agents get (tools, skill) is read from there.
 */
export const placeStandInEngine = (dataDir: string, engine: EngineEndpoint, packageFolder: string): void => {
  const extensions = path.join(dataDir, "extensions");
  const files: Record<string, string> = {
    "extension.json": JSON.stringify(standInEngineDescription(ENGINE_TEST_PLATFORM!.id, packageFolder), null, 2),
    "server/index.mjs": standInServerPart(engine, true),
    ...agentPartFiles(packageFolder),
  };
  for (const [name, text] of Object.entries(files)) {
    const file = path.join(extensions, COMPUTER_ENGINE_ID, "package", name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  }
  fs.writeFileSync(path.join(extensions, "state.json"), JSON.stringify({ [COMPUTER_ENGINE_ID]: { enabled: true } }));
};

/**
 * A signed extension catalog on loopback HTTPS (the developer overrides `AUTOBYTEUS_EXTENSIONS_CATALOG_URL` and
 * `_PUBLIC_KEY`), with a key of its own; `nodeEnvironment()` is what a built node needs to read it.
 * Call `disposeHarness()` (listing-harness) in `afterAll`: it removes the publisher's certificate folder.
 */
export class TestExtensionCatalog {
  private served: Publisher | null = null;
  readonly keys = generateKeyPairSync("ed25519");

  /** Made at `start` (its certificate folder too), so a skipped suite leaves nothing. */
  get publisher(): Publisher {
    if (!this.served) throw new Error("the test catalog is not started");
    return this.served;
  }

  async start(): Promise<void> { this.served = new Publisher(); await this.served.start(); }
  async stop(): Promise<void> { await this.served?.stop(); }

  get catalogUrl(): string { return `${this.publisher.url}/extensions-catalog.json`; }

  nodeEnvironment(): Record<string, string> {
    return {
      AUTOBYTEUS_EXTENSIONS_CATALOG_URL: this.catalogUrl,
      AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: this.keys.publicKey.export({ type: "spki", format: "pem" }).toString(),
      NODE_EXTRA_CA_CERTS: this.publisher.certFile,
    };
  }

  /** Serves a package file and returns the catalog entry naming it. */
  entry(description: Json, bytes: Buffer): Json {
    const name = `/${description.id}-${description.version}-${sha256(bytes).slice(0, 8)}.tar.gz`;
    this.publisher.files.set(name, bytes);
    return { ...description, packageUrl: `${this.publisher.url}${name}`, sha256: sha256(bytes) };
  }

  /** Signs and serves the catalog; `signWith` another key makes it unverifiable. */
  publish(entries: Json[], signWith = this.keys.privateKey): void {
    const bytes = Buffer.from(JSON.stringify({ extensions: entries }));
    this.publisher.files.set("/extensions-catalog.json", bytes);
    this.publisher.files.set("/extensions-catalog.json.sig", Buffer.from(sign(null, bytes, signWith).toString("base64")));
  }
}

export const EXTENSION_FIELDS = "id name description state catalogVersion installedVersion update enabled ready message starting failureMessage notAvailableReason provides progress { message percent }";

const graphql = async (nodeUrl: string, query: string, variables: Json = {}): Promise<Json> => {
  const response = await fetch(`${nodeUrl}/graphql`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(60_000),
  });
  return await response.json() as Json;
};

/** The node's list of extensions (`refreshCatalog` fetches the catalog now). */
export const extensionList = async (nodeUrl: string, refreshCatalog = false): Promise<{ catalog: string; platform: string; extensions: Json[] }> => {
  const body = await graphql(nodeUrl, `query($refresh: Boolean!) { extensions(refreshCatalog: $refresh) { catalog platform extensions { ${EXTENSION_FIELDS} } } }`,
    { refresh: refreshCatalog });
  if (body.errors?.length) throw new Error(`extensions: ${body.errors.map((e: Json) => e.message).join(" | ")}`);
  return body.data.extensions;
};

export const extensionItem = async (nodeUrl: string, id: string, refreshCatalog = false): Promise<Json | undefined> =>
  (await extensionList(nodeUrl, refreshCatalog)).extensions.find((item) => item.id === id);

/** One extension mutation; resolves to the GraphQL body (errors included). */
export const extensionMutation = (nodeUrl: string, mutation: "installExtension" | "updateExtension" | "removeExtension", id: string): Promise<Json> =>
  graphql(nodeUrl, `mutation($id: String!) { ${mutation}(id: $id) { ${EXTENSION_FIELDS} } }`, { id });

export const setExtensionEnabled = (nodeUrl: string, id: string, enabled: boolean): Promise<Json> =>
  graphql(nodeUrl, `mutation($id: String!, $enabled: Boolean!) { setExtensionEnabled(id: $id, enabled: $enabled) { ${EXTENSION_FIELDS} } }`, { id, enabled });

/**
 * Waits, as the Extensions page polls, until the item is no longer installing or updating and its status has been
 * read; `seen` collects every distinct progress message on the way.
 */
export const settledExtension = async (nodeUrl: string, id: string, timeoutMs: number, seen: string[] = []): Promise<Json> => {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const item = await extensionItem(nodeUrl, id);
    const message = item?.progress?.message;
    if (message && seen.at(-1) !== message) seen.push(message);
    if (item && item.state !== "installing" && item.state !== "updating" && !(item.state === "installed" && item.ready === null)) return item;
    if (Date.now() > deadline) throw new Error(`${id} did not settle in ${timeoutMs} ms: ${JSON.stringify(item)}`);
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
};

/** Publishes the stand-in provider for the node's platform and installs it through the node's Install route. */
export const installStandInEngine = async (
  nodeUrl: string, catalog: TestExtensionCatalog, engine: EngineEndpoint, packageFolder: string,
): Promise<Json> => {
  const platform = (await extensionList(nodeUrl)).platform;
  const built = await standInEnginePackage(engine, platform, packageFolder);
  catalog.publish([catalog.entry(standInEngineDescription(platform, packageFolder), built.bytes)]);
  if ((await extensionList(nodeUrl, true)).catalog !== "verified") throw new Error("the test catalog does not verify");
  const started = await extensionMutation(nodeUrl, "installExtension", COMPUTER_ENGINE_ID);
  if (started.errors?.length) throw new Error(`Install: ${started.errors.map((e: Json) => e.message).join(" | ")}`);
  const item = await settledExtension(nodeUrl, COMPUTER_ENGINE_ID, 120_000);
  if (item.state !== "installed" || item.enabled !== true || item.ready !== true) throw new Error(`the stand-in did not install: ${JSON.stringify(item)}`);
  return item;
};
