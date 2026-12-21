// P-6: can a test-owned Claude Code use a loopback address and a made-up pass on the route of its own sign-in
// (no AUTOBYTEUS_CLAUDE_AUTH)? Throwaway HOME and CLAUDE_CONFIG_DIR, a local server that always answers 400.
// No real key and no provider call. Run: node <file> [path of claude]
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawn } from "node:child_process";

const claude = process.argv[2] ?? execFileSync("which", ["claude"], { encoding: "utf8" }).trim();
const root = fs.mkdtempSync(path.join(os.tmpdir(), "ab888-p6-"));
for (const name of ["home", "config"]) fs.mkdirSync(path.join(root, name));
const calls = [];
const server = http.createServer((request, response) => {
  request.resume().on("end", () => {
    const { authorization, "x-api-key": key, "anthropic-beta": beta } = request.headers;
    calls.push({ call: `${request.method} ${request.url}`, authorization, key, beta });
    response.writeHead(400, { "content-type": "application/json" })
      .end('{"type":"error","error":{"type":"invalid_request_error","message":"probe answer"}}');
  });
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
const env = {
  PATH: process.env.PATH, HOME: path.join(root, "home"), CLAUDE_CONFIG_DIR: path.join(root, "config"),
  ANTHROPIC_BASE_URL: `http://127.0.0.1:${server.address().port}`, ANTHROPIC_AUTH_TOKEN: "made-up-pass",
};
const run = (args) => new Promise((done) => {
  const child = spawn(claude, args, { env, cwd: root, stdio: ["ignore", "pipe", "pipe"] });
  let output = "";
  for (const stream of [child.stdout, child.stderr]) stream.on("data", (chunk) => { output += chunk; });
  const timer = setTimeout(() => child.kill(), 40_000);
  child.on("close", (code) => { clearTimeout(timer); done({ code, output: output.trim() }); });
});
try {
  const status = await run(["auth", "status", "--json"]);
  const { loggedIn, authMethod } = JSON.parse(status.output);
  console.log("auth status:", { code: status.code, loggedIn, authMethod });
  console.log("turn:", await run(["-p", "hi", "--model", "claude-haiku-4-5"]));
  console.log("first model call:", calls.find(({ call }) => call.startsWith("POST /v1/messages")));
} finally {
  server.close();
  fs.rmSync(root, { recursive: true, force: true });
}
