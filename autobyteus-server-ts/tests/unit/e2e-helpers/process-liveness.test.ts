/**
 * The two-server file's process liveness check (autobyteus-685 E2-2, 661 FU-11): the tools by absolute path; a missing
 * tool fails with its name, never "no process". Real processes and the machine's own `pgrep` and `lsof`.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, type ChildProcess } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";
import { liveProcessCwds, PROCESS_TOOL_CANDIDATES } from "../../e2e/helpers/process-liveness.js";

const marker = `process-liveness-probe-${process.pid}`;
let child: ChildProcess | null = null;
let folder = "";
afterEach(() => { child?.kill("SIGKILL"); child = null; if (folder) fs.rmSync(folder, { recursive: true, force: true }); folder = ""; });

describe.skipIf(process.platform === "win32")("process liveness check", () => {
  it("finds a live process's working folder, by the tools' absolute paths", async () => {
    folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "liveness-")));
    child = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)", marker], { cwd: folder, stdio: "ignore" });
    await expect.poll(() => liveProcessCwds(marker), { timeout: 10_000 }).toContain(folder);
  });

  it("no matching process is no process (pgrep exit 1)", async () => {
    expect(await liveProcessCwds(`${marker}-nothing-matches`)).toEqual([]);
  });

  it("a missing `lsof` fails with the tool named, also when nothing matches", async () => {
    const withoutLsof = { ...PROCESS_TOOL_CANDIDATES, lsof: ["/nonexistent/lsof"] };
    await expect(liveProcessCwds(`${marker}-nothing-matches`, withoutLsof)).rejects.toThrow("needs `lsof`, which is not at /nonexistent/lsof");
  });

  it("a missing `pgrep` fails with the tool named", async () => {
    await expect(liveProcessCwds(marker, { ...PROCESS_TOOL_CANDIDATES, pgrep: ["/nonexistent/pgrep"] })).rejects.toThrow("needs `pgrep`");
  });

  it("a tool that does not run is a failure, never \"no process\"", async () => {
    folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "liveness-")));
    const broken = path.join(folder, "pgrep");
    fs.writeFileSync(broken, "#!/bin/sh\nexit 3\n", { mode: 0o755 });
    await expect(liveProcessCwds(marker, { ...PROCESS_TOOL_CANDIDATES, pgrep: [broken] })).rejects.toThrow("`pgrep`");
  });
});
