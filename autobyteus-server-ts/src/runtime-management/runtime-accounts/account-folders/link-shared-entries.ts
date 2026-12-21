import fs from "node:fs";
import path from "node:path";

const stat = (p: string) => fs.lstatSync(p, { throwIfNoEntry: false });
const linked = (p: string, target: string) =>
  stat(p)?.isSymbolicLink() && path.resolve(path.dirname(p), fs.readlinkSync(p)) === target;

export class UnsharedEntry extends Error {
  constructor(readonly entry: string) { super("Conversation store not shared."); }
}

/** Only an empty directory may give way to a link. rmdir never removes content. */
export function historyEntry(source: string, folder: string, name: string, checkOnly: boolean, file = false) {
  const target = path.resolve(source, name);
  const local = path.join(folder, name);
  try {
    const current = stat(local);
    if (checkOnly) {
      if (!current || linked(local, target)) return;
      throw new UnsharedEntry(name);
    }
    fs.mkdirSync(file ? source : target, { recursive: true, mode: 0o700 });
    const destination = fs.statSync(target, { throwIfNoEntry: false });
    if (file ? destination && !destination.isFile() : !destination?.isDirectory()) throw new UnsharedEntry(name);
    if (linked(local, target)) return;
    if (current?.isDirectory()) {
      try { fs.rmdirSync(local); }
      catch (error) {
        if (linked(local, target)) return;
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
    }
    try {
      fs.symlinkSync(target, local, file ? "file" : "dir");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST" || !linked(local, target)) throw error;
    }
  } catch {
    throw new UnsharedEntry(name);
  }
}

export function linkSettings(source: string, folder: string, names: string[]) {
  for (const name of names) {
    const target = path.resolve(source, name);
    const sourceEntry = fs.statSync(target, { throwIfNoEntry: false });
    if (!sourceEntry) continue;
    const local = path.join(folder, name);
    if (!stat(local)) {
      try { fs.symlinkSync(target, local, sourceEntry.isDirectory() ? "dir" : "file"); }
      catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST" || !linked(local, target)) throw error;
      }
    } else if (!linked(local, target)) console.warn("RUNTIME_ACCOUNT_PRIVATE_SETTING", name);
  }
}

export const shellValue = (value: string) => '"' + value.replace(/["$\x60\\]/g, '\\$&') + '"';
