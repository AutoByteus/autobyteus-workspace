// API/E2E real runs of autobyteus-49 (API-01..API-07): what reaches which log when an application is used through a
// real AutoByteus. Every mark is invented here; the model is a scripted endpoint; every data folder is this run's own.
//
// Run from the worktree root, under `env -i PATH=… HOME=<temporary> TMPDIR=<temporary>`, after the server build:
//   node tickets/in-progress/autobyteus-49-app-log-without-answers/evidence/API-probe-message-channel.mjs studio <out-dir>
//   node …/API-probe-message-channel.mjs standalone <out-dir>
//   node …/API-probe-message-channel.mjs attach <out-dir> <server-url> <data-dir> <credential-file>   (desktop instance)
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../../../..");
const serverRoot = path.join(root, "autobyteus-server-ts");
const require = createRequire(path.join(serverRoot, "package.json"));
const WebSocket = require("ws");
const { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID } =
  await import(path.join(serverRoot, "tests/fixtures/application-configuration/build-package.mjs"));
const bootstrap = await import(path.join(root, "test-support/live-e2e/test-runtime-bootstrap.mjs"));

const [mode, outDir, ...rest] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const tag = randomBytes(4).toString("hex");
const UNIT = "é€𝄞水";
const MARKS = {
  answer: `mk49-answer-${tag}`, notice: `mk49-notice-${tag}`, call: `mk49-call-${tag}`, frame: `mk49-frame-${tag}`,
  unterminatedAnswer: `mk49-after-unterminated-${tag}`, large: UNIT.repeat(4),
};
const PRINTED = { line: `mk49-printed-${tag}`, child: `mk49-child-${tag}`, partial: `mk49-partial-${tag}`, childPartial: `mk49-childpartial-${tag}` };
const ERROR_MARK = `mk49-error-${tag}`;
const MODEL_KEY = "probe49-model";

const results = [];
const check = (id, name, ok, detail = "") => {
  results.push({ id, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${id} ${name}${detail ? ` | ${detail}` : ""}`);
};
const waitFor = async (label, read, timeoutMs = 120_000) => {
  const deadline = Date.now() + timeoutMs;
  let lastError = "";
  while (Date.now() < deadline) {
    try { const value = await read(); if (value) return value; } catch (error) { lastError = String(error?.message ?? error); }
    await sleep(200);
  }
  throw new Error(`Timed out waiting for ${label}. ${lastError}`);
};

/** A scripted OpenAI-compatible model, announced as an LM Studio host. Keeps every chat request. */
class ScriptedModel {
  requests = [];
  async listen(port = 0) {
    this.server = http.createServer((req, res) => void this.handle(req, res));
    await new Promise((resolve) => this.server.listen(port, "127.0.0.1", resolve));
    this.origin = `http://127.0.0.1:${this.server.address().port}`;
  }
  close() { this.server.closeAllConnections(); this.server.close(); }
  saw(text) { return this.requests.some((request) => request.includes(text)); }
  async handle(req, res) {
    if (req.method === "GET") {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ models: [{ key: MODEL_KEY, max_context_length: 65536, loaded_instances: [{ config: { context_length: 65536 } }] }] }));
      return;
    }
    let raw = "";
    for await (const chunk of req) raw += chunk;
    this.requests.push(raw);
    const chunk = (delta, finish) => ({ id: `s-${this.requests.length}`, object: "chat.completion.chunk", created: 1,
      model: MODEL_KEY, choices: [{ index: 0, delta, finish_reason: finish }] });
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.end(`data: ${JSON.stringify(chunk({ role: "assistant", content: "OK." }, null))}\n\ndata: ${JSON.stringify(chunk({}, "stop"))}\n\ndata: [DONE]\n\n`);
  }
}

/** The configuration probe application, its backend wrapped with marked queries, an echo socket and a printing onStop. */
const WRAPPER = `import base from "./probe-entry-49.mjs";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const UNIT = ${JSON.stringify(UNIT)};
const fromChild = (code) => spawnSync(process.execPath, ["-e", code], { stdio: "inherit" });

export default {
  ...base,
  lifecycle: {
    ...base.lifecycle,
    onStop: async (context) => {
      const steps = path.join(context.storage.rootPath, "stop-steps.log");
      process.once("exit", (code) => fs.appendFileSync(steps, "exit " + code + "\\n"));
      for (let step = 1; step <= 5; step += 1) {
        console.log("stop step " + step + " (console)");
        process.stdout.write("stop step " + step + " (stdout)\\n");
        process.stderr.write("stop step " + step + " (stderr)\\n");
        await new Promise((resolve) => setTimeout(resolve, 50));
        fs.appendFileSync(steps, "step " + step + "\\n");
      }
    },
  },
  queries: {
    ...base.queries,
    workerInfo: async () => ({ pid: process.pid, node: process.version, electron: process.versions.electron ?? null }),
    sendMarked: async ({ bindingId, answerMark, noticeMark, callMark }, context) => {
      await context.publishNotification("probe49.notice", { text: noticeMark });
      await context.agentExecution.sendInput({ address: { bindingId, memberAddress: null }, input: { text: callMark } });
      return { text: answerMark };
    },
    printMarked: async ({ line, childLine }) => {
      console.log(line);
      fromChild("console.log(" + JSON.stringify(childLine) + ")");
      return { printed: true };
    },
    failMarked: async ({ message }) => { throw new Error(message); },
    large: async ({ repeat }) => ({ text: UNIT.repeat(repeat) }),
    printThenAnswer: async ({ partial, childPartial, answerMark }) => {
      process.stdout.write(partial);
      fromChild("process.stdout.write(" + JSON.stringify(childPartial) + ")");
      return { text: answerMark };
    },
  },
  webSocketRoutes: [...base.webSocketRoutes, {
    path: "/echo",
    open: async (_request, session) => ({
      onMessage: async (frame) => { await session.send("echo:" + frame.text); },
      onClose() {},
    }),
  }],
};
`;

const buildApp = (destination, model) => {
  const built = buildConfigurationProbePackage({ destination, agent: true, runtimeKind: "autobyteus", model });
  const dist = path.join(built.applicationRoot, "backend", "dist");
  fs.renameSync(path.join(dist, "entry.mjs"), path.join(dist, "probe-entry-49.mjs"));
  fs.writeFileSync(path.join(dist, "entry.mjs"), WRAPPER);
  return built.packageRoot;
};

const filesUnder = (dir) => {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? filesUnder(full) : entry.isFile() ? [full] : [];
  });
};
const logFiles = (dataDir) => filesUnder(dataDir).filter((file) => path.relative(dataDir, file).split(path.sep).includes("logs"));
const findByName = (dataDir, name) => filesUnder(dataDir).filter((file) => path.basename(file) === name);
const readIf = (file) => (file && fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "");
const workerLog = (dataDir, name) => findByName(dataDir, name).filter((f) => f.includes(`${path.sep}applications${path.sep}`))[0];
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };

/** What the logs hold: every mark that any file under any `logs` folder contains. */
const searchLogs = (id, host, dataDir, extra = {}) => {
  const files = logFiles(dataDir);
  console.log(`     ${host}: ${files.length} files under logs folders:`);
  for (const file of files) console.log(`       ${path.relative(dataDir, file)} (${fs.statSync(file).size} bytes)`);
  const found = [];
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    for (const [name, mark] of Object.entries(MARKS)) if (text.includes(mark)) found.push(`${name} in ${path.relative(dataDir, file)}`);
  }
  check(id, `${host}: no file under any logs folder holds a mark of an answer, notification, frame or call`, found.length === 0, found.join("; ") || `searched ${Object.keys(MARKS).join(", ")}`);
  check(id, `${host}: the server.log file is among the searched files`, files.some((f) => path.basename(f) === "server.log"));
  // The same search must find what the application printed, or it proves nothing.
  check(id, `${host}: control, the same search finds the printed line`, files.some((f) => fs.readFileSync(f, "utf8").includes(PRINTED.line)));
  for (const [label, text] of Object.entries(extra)) {
    const inOutput = Object.entries(MARKS).filter(([, mark]) => text.includes(mark)).map(([name]) => name);
    check(id, `${host}: ${label} holds no mark`, inOutput.length === 0, inOutput.join(", "));
  }
};

/** One raw request, as a page or Studio's renderer makes it. */
const request = (url, { method = "GET", headers = {}, body } = {}) => new Promise((resolve, reject) => {
  const req = http.request(url, { method, headers: { ...headers, ...(body === undefined ? {} : { "content-type": "application/json" }) } }, (res) => {
    const chunks = [];
    res.on("data", (chunk) => chunks.push(chunk));
    res.on("end", () => {
      const text = Buffer.concat(chunks).toString("utf8");
      let parsed = text;
      try { parsed = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
      resolve({ status: res.statusCode, body: parsed, text });
    });
  });
  req.on("error", reject);
  if (body !== undefined) req.write(JSON.stringify(body));
  req.end();
});

const openSocket = async (url, headers) => {
  const socket = new WebSocket(url, { headers });
  const frames = [];
  socket.on("message", (data) => frames.push(String(data)));
  socket.on("error", () => undefined);
  await waitFor(`socket ${url.replace(/\/application-pages\/[^/]+\/[^/]+/, "/application-pages/<id>/<token>")}`, () => socket.readyState === WebSocket.OPEN, 60_000);
  return { socket, frames };
};

/**
 * The page's journey on one host. `paths.query(name)` and `paths.ws(suffix)` give the host's own URLs for a page.
 * Sends marked data every way it can travel, then prints and fails as AC-002 says.
 */
const journey = async ({ ids, host, paths, headers, dataDir, model }) => {
  const query = async (name, input) => request(await paths.query(name), { method: "POST", headers, body: { input } });
  const answered = async (name, input) => {
    const reply = await query(name, input);
    if (reply.status !== 200) throw new Error(`${name}: ${reply.status} ${reply.text.slice(0, 600)}`);
    return reply.body.result;
  };
  const worker = await answered("workerInfo", {});
  console.log(`     ${host}: worker pid ${worker.pid}, node ${worker.node}${worker.electron ? `, electron ${worker.electron}` : ""}`);

  const notifications = await openSocket(await paths.ws("backend/notifications"), headers);
  const echo = await openSocket(await paths.echo(), headers);

  const first = `first input ${tag}`;
  const run = await answered("launchProbeAgentRun", { launchRequestId: `probe49-${host}-${tag}`, text: first });
  await waitFor("the first input to reach the model", () => model.saw(first));
  await sleep(1500);

  const sent = await answered("sendMarked", { bindingId: run.bindingId, answerMark: MARKS.answer, noticeMark: MARKS.notice, callMark: MARKS.call });
  check(ids.messages, `${host}: the marked query answer arrives`, sent.text === MARKS.answer);
  const noticed = await waitFor("the marked notification", () => notifications.frames.find((frame) => frame.includes(MARKS.notice)), 30_000).catch(() => null);
  check(ids.messages, `${host}: the marked notification arrives on the page's socket`, Boolean(noticed));
  echo.socket.send(MARKS.frame);
  const echoed = await waitFor("the echo frame", () => echo.frames.find((frame) => frame === `echo:${MARKS.frame}`), 30_000).catch(() => null);
  check(ids.messages, `${host}: the marked WebSocket frame arrives from the backend`, Boolean(echoed));
  const reached = await waitFor("the marked input at the model", () => model.saw(MARKS.call), 60_000).catch(() => false);
  check(ids.messages, `${host}: the marked input of the backend's call into AutoByteus arrives (the run sends it to the model)`, Boolean(reached));

  const printed = await answered("printMarked", { line: PRINTED.line, childLine: PRINTED.child });
  const failed = await query("failMarked", { message: ERROR_MARK });
  check(ids.logs, `${host}: the failing request answers its message`, failed.status >= 400 && failed.text.includes(ERROR_MARK), `status ${failed.status}`);

  let started = Date.now();
  const big = await answered("large", { repeat: 300_000 });
  const bigMs = Date.now() - started;
  const bytes = Buffer.byteLength(big.text, "utf8");
  check(ids.large, `${host}: a ${bytes}-byte multi-byte answer arrives identical`, big.text === UNIT.repeat(300_000), `${bigMs} ms`);
  started = Date.now();
  const after = await answered("printThenAnswer", { partial: PRINTED.partial, childPartial: PRINTED.childPartial, answerMark: MARKS.unterminatedAnswer });
  check(ids.large, `${host}: an answer right after output without a line break arrives identical`, after.text === MARKS.unterminatedAnswer, `${Date.now() - started} ms`);
  await sleep(1500);

  const stdoutLog = workerLog(dataDir, "worker.stdout.log");
  const stderrLog = workerLog(dataDir, "worker.stderr.log");
  const out = readIf(stdoutLog);
  const err = readIf(stderrLog);
  check(ids.logs, `${host}: the printed line is in worker.stdout.log`, printed.printed && out.split("\n").includes(PRINTED.line));
  check(ids.logs, `${host}: the child process's printed line is in worker.stdout.log`, out.split("\n").includes(PRINTED.child));
  check(ids.logs, `${host}: the output without a line break is in worker.stdout.log`, out.includes(PRINTED.partial) && out.includes(PRINTED.childPartial));
  const stack = err.slice(err.indexOf(`Error: ${ERROR_MARK}`));
  check(ids.logs, `${host}: the error's stack is in worker.stderr.log`, err.includes(`Error: ${ERROR_MARK}`) && /\n\s+at .+entry/.test(stack));
  check(ids.logs, `${host}: worker.stdout.log holds no JSON-RPC message`, !out.includes("\"jsonrpc\""));
  notifications.socket.close();
  echo.socket.close();
  return { worker, run, stdoutLog, stderrLog };
};

const excerpt = (label, file) => {
  console.log(`     ----- ${label} (${file ? path.basename(file) : "missing"}), whole file -----`);
  for (const line of readIf(file).split("\n")) console.log(`     | ${line.slice(0, 200)}`);
  console.log("     ----- end -----");
};

// Studio's page routes: the descriptor gives the page path, as Studio fetches it before it loads the page.
const studioPaths = (serverUrl, applicationId, headers) => {
  const pagePath = async () => {
    const reply = await request(`${serverUrl}/rest/applications/${encodeURIComponent(applicationId)}/page`, { headers });
    if (reply.status !== 200) throw new Error(`page descriptor: ${reply.status} ${reply.text.slice(0, 300)}`);
    return reply.body.pagePath;
  };
  const ws = async (suffix) => `${serverUrl.replace("http", "ws")}/ws${await pagePath()}/${suffix}`;
  return { query: async (name) => `${serverUrl}/rest${await pagePath()}/backend/queries/${name}`, ws, echo: () => ws("backend/routes/echo") };
};

const graphql = async (serverUrl, headers, text, variables = {}) => {
  const reply = await request(`${serverUrl}/graphql`, { method: "POST", headers, body: { query: text, variables } });
  if (reply.body?.errors?.length || reply.status !== 200) throw new Error(JSON.stringify(reply.body).slice(0, 1500));
  return reply.body.data;
};

const installApp = async (serverUrl, headers, model, packageDir) => {
  const data = await graphql(serverUrl, headers, `mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}`);
  const identifier = data.reloadProviderModelCatalog.llmModels.map((m) => m.modelIdentifier).find((id) => id.startsWith(MODEL_KEY));
  if (!identifier) throw new Error("The scripted model is not listed.");
  const packageRoot = buildApp(packageDir, identifier);
  const imported = await graphql(serverUrl, headers, `mutation($input: ImportApplicationPackageInput!){ importApplicationPackage(input:$input){ packageId applicationCount } }`,
    { input: { sourceKind: "LOCAL_PATH", source: packageRoot } });
  const packageId = imported.importApplicationPackage.filter((p) => p.applicationCount > 0).at(-1).packageId;
  const applications = await graphql(serverUrl, headers, "{ listApplications { id localApplicationId } }");
  const applicationId = applications.listApplications.find((a) => a.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID).id;
  const ready = await request(`${serverUrl}/rest/applications/${encodeURIComponent(applicationId)}/backend/ensure-ready`, { method: "POST", headers });
  if (ready.status !== 200) throw new Error(`ensure-ready: ${ready.status} ${ready.text.slice(0, 600)}`);
  return { applicationId, packageId, packageRoot, identifier };
};

const temp = (label) => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `aabl49-${label}-`)));
const stopRecord = (dataDir) => findByName(dataDir, "stop-steps.log")[0];
const STOPPED = "step 1\nstep 2\nstep 3\nstep 4\nstep 5\nexit 0\n";
const clearStopRecord = (dataDir) => { for (const file of findByName(dataDir, "stop-steps.log")) fs.rmSync(file); };
const countLines = (text, pattern) => text.split("\n").filter((line) => pattern.test(line)).length;

async function studio() {
  const model = new ScriptedModel();
  await model.listen();
  const runtimeRoot = path.join(bootstrap.testRuntimeRoot, `aabl49-${Date.now()}-${tag}`);
  const environment = () => ({ HOME: temp("home"), OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: model.origin });
  const start = async () => bootstrap.startBuiltTestServer({ runtimeRoot, port: await bootstrap.reserveLoopbackPort(), timeoutMs: 240_000, environment: environment() });
  let server;
  try {
    server = await start();
    const headersOf = (running) => ({ authorization: `Bearer ${running.ownerCredential}`, origin: "null" });
    let headers = headersOf(server);
    const studioHeaders = { authorization: `Bearer ${server.ownerCredential}` };
    const app = await installApp(server.serverUrl, studioHeaders, model, path.join(temp("pkg"), "package"));
    const dataDir = server.runtimeRoot;
    const ids = { messages: "API-01", logs: "API-02", large: "API-03" };
    const first = await journey({ ids, host: "Studio", paths: studioPaths(server.serverUrl, app.applicationId, studioHeaders), headers, dataDir, model });
    searchLogs("API-01", "Studio", dataDir, { "the server process's own output": server.output() });
    excerpt("Studio", first.stdoutLog);
    excerpt("Studio", first.stderrLog);

    // API-04a: the developer updates the package and reloads it.
    clearStopRecord(dataDir);
    const outBefore = readIf(first.stdoutLog).length;
    const errBefore = readIf(first.stderrLog).length;
    await graphql(server.serverUrl, studioHeaders, `mutation($packageId:String!){ reloadApplicationPackage(packageId:$packageId){ packageId } }`, { packageId: app.packageId });
    await waitFor("the old worker to exit", () => !alive(first.worker.pid), 30_000);
    const reloadOut = readIf(first.stdoutLog).slice(outBefore);
    const reloadErr = readIf(first.stderrLog).slice(errBefore);
    check("API-04", "reload: onStop finished every step and the worker exited 0", readIf(stopRecord(dataDir)) === STOPPED, JSON.stringify(readIf(stopRecord(dataDir))));
    check("API-04", "reload: what onStop printed is in the logs", countLines(reloadOut, /^stop step \d \((console|stdout)\)$/) === 10 && countLines(reloadErr, /^stop step \d \(stderr\)$/) === 5);
    const paths = studioPaths(server.serverUrl, app.applicationId, studioHeaders);
    const again = await waitFor("an answer after the reload", async () => {
      const reply = await request(await paths.query("workerInfo"), { method: "POST", headers, body: { input: {} } });
      return reply.status === 200 ? reply.body.result : null;
    }, 90_000);
    check("API-04", "reload: a new worker answers", again.pid !== first.worker.pid, `pid ${first.worker.pid} -> ${again.pid}`);

    // API-04b: the user quits AutoByteus while the application is loaded.
    clearStopRecord(dataDir);
    const outQuit = readIf(first.stdoutLog).length;
    const errQuit = readIf(first.stderrLog).length;
    await server.stop();
    await waitFor("the worker to exit after the quit", () => !alive(again.pid), 30_000);
    check("API-04", "quit: onStop finished every step and the worker exited 0", readIf(stopRecord(dataDir)) === STOPPED, JSON.stringify(readIf(stopRecord(dataDir))));
    check("API-04", "quit: what onStop printed is in the logs", countLines(readIf(first.stdoutLog).slice(outQuit), /^stop step \d \((console|stdout)\)$/) === 10
      && countLines(readIf(first.stderrLog).slice(errQuit), /^stop step \d \(stderr\)$/) === 5);

    // API-04c: AutoByteus ends without stopping the application.
    server = await start();
    headers = headersOf(server);
    const restarted = studioPaths(server.serverUrl, app.applicationId, { authorization: `Bearer ${server.ownerCredential}` });
    const third = await waitFor("an answer after the restart", async () => {
      const reply = await request(await restarted.query("workerInfo"), { method: "POST", headers, body: { input: {} } });
      return reply.status === 200 ? reply.body.result : null;
    }, 90_000);
    clearStopRecord(dataDir);
    server.child.kill("SIGKILL");
    await waitFor("the worker to exit after the host was killed", () => !alive(third.pid), 30_000).catch(() => null);
    check("API-04", "host killed: the worker is gone", !alive(third.pid));
    check("API-04", "host killed: onStop finished every step and the worker exited 0", readIf(stopRecord(dataDir)) === STOPPED, JSON.stringify(readIf(stopRecord(dataDir))));
    searchLogs("API-04", "Studio, after the three stops", dataDir);
    fs.copyFileSync(path.join(dataDir, "logs", "server.log"), path.join(outDir, "API-01-studio-server.log"));
  } finally {
    if (server && server.child.exitCode === null) server.child.kill("SIGKILL");
    await sleep(500);
    await bootstrap.removeOwnedTestRuntime(runtimeRoot).catch((error) => console.log(`cleanup: ${error.message}`));
    model.close();
  }
}

async function standalone() {
  const model = new ScriptedModel();
  await model.listen();
  const scratch = temp("standalone");
  const home = path.join(scratch, "home");
  const project = path.join(scratch, "project");
  const dataDir = path.join(scratch, "data");
  fs.mkdirSync(home);
  const env = { PATH: process.env.PATH, HOME: home, TMPDIR: scratch, OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: model.origin };
  const cli = path.join(root, "autobyteus-application-devkit", "dist", "cli.js");
  let child;
  let terminal = "";
  try {
    const created = spawnSync(process.execPath, [cli, "create", project, "--id", CONFIGURATION_PROBE_APPLICATION_ID, "--name", "Configuration Probe"], { env, encoding: "utf8" });
    if (created.status !== 0) throw new Error(`create: ${created.stdout}${created.stderr}`);
    // The model identifier names the model's host, as a developer's own package would name theirs.
    const identifier = `${MODEL_KEY}:lmstudio@127.0.0.1:${new URL(model.origin).port}`;
    const packageRoot = buildApp(path.join(scratch, "package"), process.env.PROBE49_MODEL_IDENTIFIER ?? identifier);
    const port = await bootstrap.reserveLoopbackPort();
    child = spawn(process.execPath, [cli, "start", "--project-root", project, "--package-root", packageRoot, "--data-dir", dataDir,
      "--autobyteus", serverRoot, "--port", String(port)], { env, cwd: scratch, detached: true, stdio: ["ignore", "pipe", "pipe"] });
    let ended = null;
    child.once("close", (code, signal) => { ended = { code, signal }; });
    child.stdout.on("data", (chunk) => { terminal += chunk; });
    child.stderr.on("data", (chunk) => { terminal += chunk; });
    const url = await waitFor("the standalone host", () => {
      if (ended) throw new Error(`start ended: ${JSON.stringify(ended)} ${terminal.slice(-2000)}`);
      return /Standalone application ready: (\S+)/.exec(terminal)?.[1];
    }, 300_000);
    console.log(`     standalone: ${url} (devkit start, data folder ${path.basename(dataDir)})`);
    const origin = new URL(url).origin;
    const paths = {
      query: async (name) => `${origin}/_autobyteus/backend/queries/${name}`,
      ws: async (suffix) => `${origin.replace("http", "ws")}/_autobyteus/${suffix}`,
      echo: async () => `${origin.replace("http", "ws")}/_autobyteus/backend/ws/echo`,
    };
    const ids = { messages: "API-05", logs: "API-06", large: "API-05" };
    const result = await journey({ ids, host: "standalone", paths, headers: { origin }, dataDir, model });
    searchLogs("API-05", "standalone", dataDir);
    check("API-05", "standalone: the terminal holds no mark of an answer, notification, frame or call",
      !Object.values(MARKS).some((mark) => terminal.includes(mark)), Object.entries(MARKS).filter(([, m]) => terminal.includes(m)).map(([n]) => n).join(", "));
    const shown = terminal.slice(terminal.indexOf(`Error: ${ERROR_MARK}`));
    check("API-06", "standalone: the error's stack is also in the terminal", terminal.includes(`Error: ${ERROR_MARK}`) && /\n\s+at .+entry/.test(shown));
    excerpt("standalone", result.stdoutLog);
    excerpt("standalone", result.stderrLog);

    // API-06: the developer presses Ctrl-C (SIGINT to the terminal's process group).
    clearStopRecord(dataDir);
    const outBefore = readIf(result.stdoutLog).length;
    const errBefore = readIf(result.stderrLog).length;
    process.kill(-child.pid, "SIGINT");
    await waitFor("start to end after Ctrl-C", () => ended, 60_000).catch(() => null);
    check("API-06", "standalone: Ctrl-C ends start", Boolean(ended), JSON.stringify(ended));
    await waitFor("the worker to exit after Ctrl-C", () => !alive(result.worker.pid), 30_000).catch(() => null);
    check("API-06", "standalone: no worker is left after Ctrl-C", !alive(result.worker.pid));
    console.log(`     OBSERVED standalone Ctrl-C: stop-steps.log=${JSON.stringify(readIf(stopRecord(dataDir)))}; `
      + `onStop lines added to stdout log ${countLines(readIf(result.stdoutLog).slice(outBefore), /^stop step/)}, to stderr log ${countLines(readIf(result.stderrLog).slice(errBefore), /^stop step/)}`);
    fs.writeFileSync(path.join(outDir, "API-06-standalone-terminal.log"), terminal);
    fs.copyFileSync(path.join(dataDir, "logs", "server.log"), path.join(outDir, "API-05-standalone-server.log"));
  } finally {
    if (terminal) fs.writeFileSync(path.join(outDir, "API-06-standalone-terminal.log"), terminal);
    if (child && child.exitCode === null && child.signalCode === null) { try { process.kill(-child.pid, "SIGKILL"); } catch { /* gone */ } }
    await sleep(500);
    fs.rmSync(scratch, { recursive: true, force: true });
    model.close();
  }
}

/** The desktop instance: its server is running already. The credential is read from a file this run wrote. */
async function attach([serverUrl, dataDir, credentialFile, modelPort]) {
  const model = new ScriptedModel();
  await model.listen(Number(modelPort));
  try {
    const authorization = fs.readFileSync(credentialFile, "utf8").trim();
    const studioHeaders = { authorization };
    const app = await installApp(serverUrl, studioHeaders, model, path.join(temp("pkg"), "package"));
    const ids = { messages: "API-07", logs: "API-07", large: "API-07" };
    const result = await journey({ ids, host: "desktop", paths: studioPaths(serverUrl, app.applicationId, studioHeaders), headers: { authorization, origin: "null" }, dataDir, model });
    console.log(`     desktop: the worker runs on ${result.worker.electron ? `Electron ${result.worker.electron}` : "plain Node"}`);
    check("API-07", "desktop: the worker runs on Electron's Node", Boolean(result.worker.electron));
    searchLogs("API-07", "desktop", dataDir);
    excerpt("desktop", result.stdoutLog);
    excerpt("desktop", result.stderrLog);
  } finally {
    model.close();
  }
}

try {
  if (mode === "studio") await studio();
  else if (mode === "standalone") await standalone();
  else if (mode === "attach") await attach(rest);
  else throw new Error(`Unknown mode ${mode}`);
} catch (error) {
  check("PROBE", "the run reached its end", false, String(error?.stack ?? error).slice(0, 3000));
}
const failed = results.filter((r) => !r.ok).length;
console.log(`SUMMARY ${mode}: ${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
