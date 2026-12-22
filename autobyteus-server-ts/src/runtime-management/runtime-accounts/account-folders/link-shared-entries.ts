import fs from "node:fs";
import path from "node:path";

const stat = (p: string) => fs.lstatSync(p, { throwIfNoEntry: false });
const linked = (p: string, target: string) =>
  stat(p)?.isSymbolicLink() && path.resolve(path.dirname(p), fs.readlinkSync(p)) === target;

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
