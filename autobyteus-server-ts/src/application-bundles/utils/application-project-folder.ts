import { readFileSync } from "node:fs";
import path from "node:path";

/** The nearest matching source manifest above this output, never a containing repository by inference. */
export function projectFolderOf(packageRoot: string, localApplicationId: string): string | null {
  for (let dir = path.dirname(path.resolve(packageRoot)); ; dir = path.dirname(dir)) {
    try {
      const manifest = JSON.parse(readFileSync(path.join(dir, "application.json"), "utf8"));
      if (manifest?.id === localApplicationId) return dir;
    } catch { /* No readable source manifest at this level. */ }
    if (path.dirname(dir) === dir) return null;
  }
}
