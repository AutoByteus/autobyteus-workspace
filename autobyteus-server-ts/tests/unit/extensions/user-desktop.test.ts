/**
 * autobyteus-94: how the node reads the user's desktop. The version reads are counted with a stand-in that takes 30 ms:
 * one that answered at once would hide several reads running at the same time.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userDesktopReader } from "../../../src/extensions/services/user-desktop.js";

const GNOME = { XDG_CURRENT_DESKTOP: "ubuntu:GNOME", XDG_SESSION_TYPE: "wayland" };

/** Answers the n-th read with `answer(n)` after 30 ms; counts the reads and the most that ran at once. */
const gnomeShell = (answer: (n: number) => string | null = () => "50.1") => {
  const counted = { reads: 0, running: 0, most: 0 };
  const version = async (): Promise<string | null> => {
    const n = ++counted.reads;
    counted.most = Math.max(counted.most, ++counted.running);
    await new Promise((resolve) => setTimeout(resolve, 30));
    counted.running -= 1;
    return answer(n);
  };
  return { counted, version };
};

describe("userDesktopReader", () => {
  it("names GNOME with the version GNOME Shell answers and the session type", async () => {
    await expect(userDesktopReader("linux-x64", GNOME, gnomeShell().version)())
      .resolves.toEqual({ name: "GNOME", version: "50.1", session: "wayland" });
  });

  it("names another desktop by the first name, without a version and without asking GNOME Shell", async () => {
    const { counted, version } = gnomeShell();
    await expect(userDesktopReader("linux-arm64", { XDG_CURRENT_DESKTOP: "KDE" }, version)())
      .resolves.toEqual({ name: "KDE", version: null, session: null });
    expect(counted.reads).toBe(0);
  });

  it("does not call a desktop GNOME when GNOME Shell does not answer", async () => {
    const env = { XDG_CURRENT_DESKTOP: "Budgie:GNOME", XDG_SESSION_TYPE: "x11" };
    await expect(userDesktopReader("linux-x64", env, gnomeShell(() => null).version)())
      .resolves.toEqual({ name: "Budgie", version: null, session: "x11" });
  });

  it.each([
    ["on macOS", "darwin-arm64", GNOME],
    ["without XDG_CURRENT_DESKTOP (a server, SSH, the Windows app's node)", "linux-x64", { XDG_SESSION_TYPE: "tty" }],
    ["with an empty XDG_CURRENT_DESKTOP", "linux-x64", { XDG_CURRENT_DESKTOP: "" }],
  ])("sees no desktop %s", async (_name, platform, env) => {
    const { counted, version } = gnomeShell();
    await expect(userDesktopReader(platform, env, version)()).resolves.toBeNull();
    expect(counted.reads).toBe(0);
  });

  it("starts one read for calls at the same time, and keeps the version once read", async () => {
    const { counted, version } = gnomeShell();
    const read = userDesktopReader("linux-x64", GNOME, version);
    const answers = await Promise.all(Array.from({ length: 7 }, () => read()));
    await read();
    expect(new Set(answers.map((answer) => answer?.version))).toEqual(new Set(["50.1"]));
    expect(counted).toEqual({ reads: 1, running: 0, most: 1 });
  });

  it("reads again after a failed read", async () => {
    const { counted, version } = gnomeShell((n) => (n === 1 ? null : "50.1"));
    const read = userDesktopReader("linux-x64", GNOME, version);
    const first = await Promise.all([read(), read()]);
    expect(first).toEqual([{ name: "ubuntu", version: null, session: "wayland" }, { name: "ubuntu", version: null, session: "wayland" }]);
    expect(counted.reads).toBe(1);
    await expect(read()).resolves.toMatchObject({ name: "GNOME", version: "50.1" });
    await read();
    expect(counted.reads).toBe(2);
    expect(counted.most).toBe(1);
  });
});

/** The real question to `gnome-shell`, answered by a script of that name on `PATH`. */
describe.skipIf(process.platform === "win32")("userDesktopReader asking the program `gnome-shell`", () => {
  const folders: string[] = [];
  afterEach(async () => {
    vi.unstubAllEnvs();
    await Promise.all(folders.splice(0).map((folder) => fs.rm(folder, { recursive: true, force: true })));
  });

  const withProgram = async (script: string | null) => {
    const folder = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-gnome-shell-"));
    folders.push(folder);
    if (script !== null) await fs.writeFile(path.join(folder, "gnome-shell"), `#!/bin/sh\n${script}\n`, { mode: 0o755 });
    vi.stubEnv("PATH", folder);
    return (await userDesktopReader("linux-x64", GNOME)())?.version ?? null;
  };

  it.each([
    ['[ "$1" = "--version" ] && echo "GNOME Shell 46.0"', "46.0"],
    ["echo 'GNOME Shell 48.rc'", "48"],
    ["echo 'GNOME Shell 50.1'; exit 1", null],
    ["echo 'something else'", null],
    [null, null],
  ])("%s answers %s", async (script, expected) => {
    await expect(withProgram(script)).resolves.toBe(expected);
  });

  it("gives up after 5 seconds", async () => {
    const started = Date.now();
    await expect(withProgram("exec /bin/sleep 60")).resolves.toBeNull();
    expect(Date.now() - started).toBeGreaterThanOrEqual(4_900);
    expect(Date.now() - started).toBeLessThan(15_000);
  }, 20_000);
});
