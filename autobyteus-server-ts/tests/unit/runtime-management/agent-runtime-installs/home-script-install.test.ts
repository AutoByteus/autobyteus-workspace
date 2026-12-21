import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installEntryOfCommand } from "../../../../src/runtime-management/agent-runtime-installs/agent-runtime-install-catalog.js";
import { createPackageInstaller, type PackageProcessFactory } from "../../../../src/runtime-management/agent-runtime-installs/runtime-package-install.js";
import { RuntimeProcessOperation } from "../../../../src/runtime-management/agent-runtimes/runtime-process-operation.js";

const entry = installEntryOfCommand("grok");
let stagingDir: string;
beforeEach(() => { stagingDir = fs.mkdtempSync(path.join(os.tmpdir(), "script-")); });
afterEach(() => {
  vi.unstubAllEnvs();
  fs.rmSync(stagingDir, { recursive: true, force: true });
});

const run = (script: string, channel = "unified", factory?: PackageProcessFactory) => {
  const fetch = vi.fn(async () => script);
  const install = createPackageInstaller(factory, fetch)({ entry, channel, version: "2.0.25", stagingDir, nodeDir: null });
  return { install, fetch };
};

describe("Grok installer", () => {
  it.each([
    ["stable", "https://x.ai/cli/install.sh", "grok"],
    ["unified", "https://x.ai/cli/unified/install.sh", "agent-host"],
  ])("keeps only the real file for %s and isolates the installer's environment", async (channel, url, program) => {
    for (const key of ["GROK_HOME", "GROK_BIN_DIR", "GROK_CHANNEL", "GROK_DEPLOYMENT_KEY", "SERVER_ONLY_SECRET"]) vi.stubEnv(key, "not-the-installer");
    const { install, fetch } = run([
      "set -eu", 'test "$1" = 2.0.25', 'test "$GROK_HOME" = "$HOME/.grok"', 'test "$GROK_BIN_DIR" = "$HOME/.grok/bin"',
      'test "$TMPDIR" = "$HOME/.tmp"', 'test -d "$TMPDIR"', 'test "$GROK_CHANNEL" = stable', 'test -z "$GROK_DEPLOYMENT_KEY"',
      'test -z "${SERVER_ONLY_SECRET-}"', 'test "${PATH%%:*}" = "$GROK_BIN_DIR"', 'mkdir -p "$GROK_BIN_DIR"', 'echo installed > "$HOME/program"',
      'ln -s "$HOME/program" "$GROK_BIN_DIR/' + program + '"',
    ].join("\n"), channel);
    expect(await install.finished).toMatchObject({ ok: true });
    expect(fetch).toHaveBeenCalledWith(url);
    expect(fs.readdirSync(stagingDir)).toEqual(["grok"]);
    expect(fs.readFileSync(path.join(stagingDir, "grok"), "utf8")).toBe("installed\n");
    expect(fs.existsSync(stagingDir + ".install.sh")).toBe(false);
  });

  it.each(["exit 1", "exit 0", 'mkdir -p "$GROK_BIN_DIR"; touch "$HOME/../other"; ln -s "$HOME/../other" "$GROK_BIN_DIR/agent-host"'])(
    "rejects a failed, missing or external program: %s", async (script) => {
      expect(await run(script).install.finished).toMatchObject({ ok: false });
      expect(fs.existsSync(path.join(stagingDir, "grok"))).toBe(false);
      expect(fs.existsSync(stagingDir + ".install.sh")).toBe(false);
    });

  it("cancels the script and its downloads", async () => {
    const { install } = run("echo working; sleep 15 & wait");
    await vi.waitFor(() => expect(install.latestLine()).toBe("working"), { timeout: 3000 });
    install.cancel();
    expect(await install.finished).toMatchObject({ ok: false });
    expect(fs.existsSync(stagingDir + ".install.sh")).toBe(false);
  }, 8000);

  it("reports timeout instead of stale installer progress", async () => {
    const { install } = run("echo installing; sleep 15 & wait", "unified",
      (argv, options) => new RuntimeProcessOperation(argv, { ...options, timeoutMs: 1000 }));
    expect(await install.finished).toEqual({ ok: false, output: "grok install script timed out." });
  }, 8000);
});
