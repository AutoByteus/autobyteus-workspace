/**
 * The user's desktop of this node (autobyteus-94): what `XDG_CURRENT_DESKTOP` and `XDG_SESSION_TYPE` say, and for GNOME
 * the version GNOME Shell answers. Nothing here opens a window or a portal session.
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { UserDesktop } from "../domain/extension-requirements.js";

const GNOME_SHELL_LIMIT_MS = 5_000;

/** The version `gnome-shell --version` prints (`GNOME Shell 50.1`); `null` when it does not answer in that form. */
const askGnomeShell = async (): Promise<string | null> => {
  try {
    const { stdout } = await promisify(execFile)("gnome-shell", ["--version"], { timeout: GNOME_SHELL_LIMIT_MS, killSignal: "SIGKILL" });
    return /^GNOME Shell (\d+(?:\.\d+)*)/.exec(stdout)?.[1] ?? null;
  } catch {
    return null;
  }
};

/**
 * `null` when this is not Linux or no desktop is named. A desktop is called GNOME, with its version, when it calls itself
 * GNOME and GNOME Shell answers; otherwise it is the first name, without a version. A version once read is kept for the
 * life of the process, a read that is running is shared, and a failed one is dropped, so the next call reads again.
 */
export const userDesktopReader = (
  platform: string, env: NodeJS.ProcessEnv, gnomeShellVersion: () => Promise<string | null> = askGnomeShell,
): () => Promise<UserDesktop | null> => {
  let reading: Promise<string | null> | null = null;
  const gnomeVersion = (): Promise<string | null> => reading ??= gnomeShellVersion().then((version) => {
    if (version === null) reading = null;
    return version;
  });
  return async () => {
    const names = platform.startsWith("linux-") ? (env.XDG_CURRENT_DESKTOP ?? "").split(":").filter(Boolean) : [];
    if (!names.length) return null;
    const session = env.XDG_SESSION_TYPE || null;
    const version = names.includes("GNOME") ? await gnomeVersion() : null;
    return version ? { name: "GNOME", version, session } : { name: names[0]!, version: null, session };
  };
};
