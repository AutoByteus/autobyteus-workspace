import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { EVERY_INSTANCE_FOLDER_PATTERNS, shellWord } from "./evaluation-instance-folder.js";
import { inside, type SandboxFormInput } from "./sandbox-folders.js";

/**
 * The Mac's form of an evaluation instance's sandbox (autobyteus-1050): the `sandbox-exec` profile, the launch file, and
 * the small programs that stand in for `ps`, `pgrep`, `pkill`, `top` and `mktemp`. The system's list of programs is
 * closed to the instance; its stand-ins may start the real ones, and they keep what can be signalled from inside. The
 * system's `mktemp` passes over `TMPDIR`; its stand-in does not. A login shell keeps the `PATH` it was given, so the
 * stand-ins stay first in it: `path_helper`, which would put the system's program folders before them, may not run.
 */

const COMMANDS = fileURLToPath(new URL("./macos-commands/", import.meta.url));

/** A program sees and signals its own sandbox's programs only, and starts with everything else allowed. */
const PROGRAM_RULES = `(version 1)
(allow default)
; the group too: the app and all its instances share one, and "others" leaves it out
(deny process-info* (target others) (target pgrp))
(allow process-info* (target self) (target same-sandbox))
(deny signal (target others) (target pgrp))
; children: one with a sandbox of its own, such as an instance started here, is in another sandbox
(allow signal (target self) (target children) (target same-sandbox))
(deny mach-lookup (global-name "com.apple.sysmond"))
(deny sysctl-read (sysctl-name-prefix "kern.proc."))
; our ps, pgrep and top are dash scripts: only dash may start the real ones, outside the sandbox
(allow process-exec* (with no-sandbox)
  (require-all (process-path "/bin/dash") (require-any (literal "/bin/ps") (literal "/usr/bin/pgrep") (literal "/usr/bin/top"))))
; a program's own sandbox (Codex, swift) can't be made inside this one
(allow process-exec* (with no-sandbox) (literal "/usr/bin/sandbox-exec"))
; a login shell's files ask whether it may run, and keep the PATH they were given when not
(deny process-exec* (literal "/usr/libexec/path_helper"))
`;

/** A rule without a filter would cover everything, so an empty one is left out. */
const rule = (words: string, filters: readonly string[]): string =>
  filters.length ? `(${words} ${filters.join(" ")})\n` : "";
const filter = (kind: "literal" | "subpath", paths: readonly string[]): string[] =>
  paths.map((each) => `(${kind} ${JSON.stringify(each)})`);

const profile = (input: SandboxFormInput): string => {
  const { closed, links, openedAgain, closedAgain, openedOnceMore } = input.folders;
  const patterns = EVERY_INSTANCE_FOLDER_PATTERNS.map((pattern) => new RegExp(pattern));
  const isClosed = (target: string): boolean =>
    closed.some((folder) => inside(folder, target)) || patterns.some((pattern) => pattern.test(target));

  /** What is opened, after the rules that let a program find its way there. */
  const opened = (folders: readonly string[], onTheWay: typeof links): string => {
    const above = new Set<string>();
    for (const target of [...folders, ...onTheWay.map((link) => link.path)]) {
      for (let up = path.dirname(target); isClosed(up); up = path.dirname(up)) above.add(up);
    }
    return rule("allow file-read-metadata", filter("literal", [...above]))
      + rule("allow file-read*", filter("literal", onTheWay.map((link) => link.path)))
      + rule("allow file-read* file-write*", filter("subpath", folders));
  };

  return PROGRAM_RULES
    + rule("deny file-read* file-write*", [
      ...filter("subpath", closed),
      ...EVERY_INSTANCE_FOLDER_PATTERNS.map((pattern) => `(regex #"${pattern}")`),
    ])
    + opened([...openedAgain, input.folder.root, input.folder.temporaryFolder], links)
    + (closedAgain.length
      ? rule("deny file-read* file-write*", filter("subpath", closedAgain))
        + opened(openedOnceMore, links.filter((link) => closedAgain.some((each) => inside(each, link.path))))
      : "");
};

/** The program folders the system's lists name, in the order `path_helper` puts them into a login shell's `PATH`. */
const listedFolders = (): string[] => {
  const more = "/etc/paths.d";
  const added = fs.existsSync(more)
    ? fs.readdirSync(more, { withFileTypes: true }).filter((entry) => entry.isFile())
      .map((entry) => path.join(more, entry.name)).sort()
    : [];
  return ["/etc/paths", ...added].flatMap((list) => fs.readFileSync(list, "utf8").split("\n").filter(Boolean));
};

/** Writes the sandbox's files into the instance's folder; answers what the instance's environment gets on top. */
export const macosSandbox = (input: SandboxFormInput): Readonly<Record<string, string>> => {
  const { folder, env } = input;
  const command = (name: string): string => fs.readFileSync(path.join(COMMANDS, name), "utf8");
  const pgrep = command("pgrep");
  folder.writeCommands({ ps: command("ps"), pgrep, pkill: pgrep, top: command("top"), mktemp: command("mktemp") });
  folder.writeSandbox(profile(input),
    `#!/bin/sh\nexec /usr/bin/sandbox-exec -f ${shellWord(folder.sandboxFile)} "$@"\n`);
  // Without `path_helper` a login shell gets no folder from the lists, so `PATH` already holds what only they name.
  const given = env.PATH?.split(":") ?? [];
  const unnamed = [...new Set(listedFolders())].filter((each) => !given.includes(each));
  return {
    PATH: [folder.commandsFolder, env.PATH, ...unnamed].filter(Boolean).join(":"),
    TMPDIR: folder.temporaryFolder,
    CLAUDE_CODE_TMPDIR: folder.temporaryFolder,
    TMUX_TMPDIR: folder.temporaryFolder,
    // Codex's own sandbox can't be made inside this one.
    CODEX_APP_SERVER_SANDBOX: "danger-full-access",
  };
};
