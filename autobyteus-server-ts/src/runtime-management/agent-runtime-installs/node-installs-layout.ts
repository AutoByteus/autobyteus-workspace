import fs from "node:fs";
import path from "node:path";
import type { NodeInstallCommand } from "./agent-runtime-install-catalog.js";

/**
 * The store's paths (C-1): `state.json`, the shims in `bin/`, the private Node in `node/<version>/`, each copy in
 * `<command>/<version>/`, and installs in progress in `.staging/` (the npm cache of an install in `.npm-cache/`). Paths only; the store's owner decides what is in them.
 */
export type NodeInstallsLayout = Readonly<{
  root: string;
  stateFile: string;
  binDir: string;
  nodeRoot: string;
  stagingRoot: string;
  npmCache: string;
  shim(command: NodeInstallCommand): string;
  nodeDir(version: string): string;
  commandDir(command: NodeInstallCommand): string;
  versionDir(command: NodeInstallCommand, version: string): string;
}>;

export const nodeInstallsLayout = (root: string): NodeInstallsLayout => Object.freeze({
  root,
  stateFile: path.join(root, "state.json"),
  binDir: path.join(root, "bin"),
  nodeRoot: path.join(root, "node"),
  stagingRoot: path.join(root, ".staging"),
  npmCache: path.join(root, ".npm-cache"),
  shim: (command: NodeInstallCommand) => path.join(root, "bin", command),
  nodeDir: (version: string) => path.join(root, "node", version),
  commandDir: (command: NodeInstallCommand) => path.join(root, command),
  versionDir: (command: NodeInstallCommand, version: string) => path.join(root, command, version),
});

/** The folder names directly inside `folder`; none when it does not exist. */
export const listFolders = (folder: string): string[] => {
  try {
    return fs.readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  } catch {
    return [];
  }
};

/** A new empty install folder in `.staging/`, named after what it installs. */
export const makeStagingFolder = (layout: NodeInstallsLayout, name: string): string => {
  fs.mkdirSync(layout.stagingRoot, { recursive: true });
  return fs.mkdtempSync(path.join(layout.stagingRoot, `${name}-`));
};

export const removeFolder = (folder: string): void => {
  fs.rmSync(folder, { recursive: true, force: true });
};
