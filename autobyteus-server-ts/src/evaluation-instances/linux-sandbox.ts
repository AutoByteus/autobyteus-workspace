import fs from "node:fs";
import { shellWord } from "./evaluation-instance-folder.js";
import type { SandboxFormInput } from "./sandbox-folders.js";

/**
 * The Linux form of an evaluation instance's sandbox (autobyteus-1050), also for Docker and the Windows app's Linux:
 * what `bwrap` is told, and the launch file. The instance gets its own list of programs and its own `/tmp`.
 */

const bwrapArguments = (input: SandboxFormInput): string[] => {
  const { folder } = input;
  const { closed, links, openedAgain, closedAgain, openedOnceMore, hidden } = input.folders;
  const close = (each: string): string[] =>
    fs.statSync(each).isDirectory() ? ["--tmpfs", each] : ["--ro-bind", "/dev/null", each];
  const bind = (from: string, to = from): string[] => ["--bind", from, to];
  return [
    "--dev-bind", "/", "/",
    ...hidden.flatMap((each) => bind(folder.temporaryFolder, each)),
    ...closed.flatMap(close),
    // Made again as they were, so that relative ones work.
    ...links.flatMap((link) => ["--symlink", link.target, link.path]),
    ...openedAgain.flatMap((each) => bind(each)),
    ...closedAgain.flatMap(close),
    ...openedOnceMore.flatMap((each) => bind(each)),
    ...bind(folder.root),
    "--unshare-pid", "--proc", "/proc", "--die-with-parent",
  ];
};

/** Writes the sandbox's files into the instance's folder; answers what the instance's environment gets on top. */
export const linuxSandbox = (input: SandboxFormInput): Readonly<Record<string, string>> => {
  const { folder } = input;
  // The arguments go through a file, so that the list of programs inside does not name the user's folders.
  folder.writeSandbox(bwrapArguments(input).map((each) => `${each}\0`).join(""),
    `#!/bin/sh\nexec bwrap --args 4 -- "$@" 4< ${shellWord(folder.sandboxFile)}\n`);
  return { TMPDIR: "/tmp" };
};
