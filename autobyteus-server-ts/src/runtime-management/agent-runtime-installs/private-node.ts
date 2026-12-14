import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { extract } from "tar";
import { compareRuntimeVersions } from "../agent-runtimes/runtime-version.js";
import { listFolders, makeStagingFolder, removeFolder, type NodeInstallsLayout } from "./node-installs-layout.js";

/** The Node the store runs JS agent runtimes and npm with (C-6): its version and its tarballs' SHA-256 from nodejs.org. */
export type PrivateNodePin = Readonly<{ version: string; sha256: Readonly<Record<string, string>> }>;

/** Node 24.24.0, from https://nodejs.org/dist/v24.24.0/SHASUMS256.txt; it must satisfy every catalog engine range. */
export const PRIVATE_NODE_PIN: PrivateNodePin = {
  version: "24.24.0",
  sha256: {
    "linux-x64": "dde10a3a9dc4b3a942ecd0aef322dd9ed3ad869eebe7988cfba8101efd6ea937",
    "linux-arm64": "b6f6681e3560e4d61ffbcd6686e25640624276f4b6b28015647bbeee0fb9a5a8",
  },
};

const DOWNLOAD_TIMEOUT_MS = 10 * 60_000;

/** Downloads `url` into `destination` and returns its SHA-256 (hex). */
export type DownloadFile = (url: string, destination: string) => Promise<string>;

export const downloadFile: DownloadFile = async (url, destination) => {
  const response = await fetch(url, { headers: { "User-Agent": "AutoByteus" }, signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });
  if (!response.ok || !response.body) throw new Error(`Download of ${url} answered HTTP ${response.status}.`);
  const hash = createHash("sha256");
  const body = Readable.fromWeb(response.body as never);
  body.on("data", (chunk: Buffer) => hash.update(chunk));
  await pipeline(body, fs.createWriteStream(destination, { mode: 0o600 }));
  return hash.digest("hex");
};

/** `linux-x64` or `linux-arm64` for this process; null where the store keeps no Node. */
export const nodePlatformKey = (platform: NodeJS.Platform, arch: string): string | null =>
  platform === "linux" && (arch === "x64" || arch === "arm64") ? `linux-${arch}` : null;

export const nodeExecutable = (nodeDir: string): string => path.join(nodeDir, "bin", "node");
export const npmCli = (nodeDir: string): string => path.join(nodeDir, "lib", "node_modules", "npm", "bin", "npm-cli.js");

/** The installed Node versions, newest first. */
export const installedNodeVersions = (layout: NodeInstallsLayout): string[] =>
  listFolders(layout.nodeRoot)
    .filter((name) => { try { return fs.statSync(nodeExecutable(layout.nodeDir(name))).isFile(); } catch { return false; } })
    .sort((left, right) => { try { return compareRuntimeVersions(right, left); } catch { return 0; } });

/**
 * The Node a shim uses: the pinned one when it is installed, else the newest installed one (the pin could not be
 * downloaded yet), else the pinned path (DS-002 installs it).
 */
export const nodeDirForShims = (layout: NodeInstallsLayout, pin: PrivateNodePin): string => {
  const installed = installedNodeVersions(layout);
  const version = installed.includes(pin.version) ? pin.version : installed[0] ?? pin.version;
  return layout.nodeDir(version);
};

/**
 * Installs the pinned Node when it is not installed: download into `.staging/`, SHA-256 against the pin, extract,
 * rename to `node/<version>/`. Throws with the reason when any step fails; nothing is left behind.
 */
export const installPrivateNode = async (input: Readonly<{
  layout: NodeInstallsLayout;
  pin: PrivateNodePin;
  platformKey: string | null;
  download: DownloadFile;
}>): Promise<void> => {
  const { layout, pin } = input;
  if (installedNodeVersions(layout).includes(pin.version)) return;
  const expected = input.platformKey ? pin.sha256[input.platformKey] : undefined;
  if (!input.platformKey || !expected) throw new Error("This node has no private Node for its platform.");
  const staging = makeStagingFolder(layout, "node");
  try {
    const name = `node-v${pin.version}-${input.platformKey}`;
    const tarball = path.join(staging, `${name}.tar.gz`);
    const actual = await input.download(`https://nodejs.org/dist/v${pin.version}/${name}.tar.gz`, tarball);
    if (actual !== expected) throw new Error(`Node ${pin.version} did not match its SHA-256.`);
    const target = path.join(staging, "node");
    fs.mkdirSync(target);
    await extract({ file: tarball, cwd: target, strip: 1 });
    fs.mkdirSync(layout.nodeRoot, { recursive: true });
    removeFolder(layout.nodeDir(pin.version));
    fs.renameSync(target, layout.nodeDir(pin.version));
  } finally {
    removeFolder(staging);
  }
};

/** Removes every installed Node except `keep`. */
export const removeOtherNodes = (layout: NodeInstallsLayout, keep: ReadonlySet<string>): void => {
  for (const version of listFolders(layout.nodeRoot)) if (!keep.has(version)) removeFolder(layout.nodeDir(version));
};
