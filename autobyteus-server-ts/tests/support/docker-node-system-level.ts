import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Only for package tests independent of the image's system changes. Never use to test
// image contents, startup compatibility, or adoption of a new image (see TESTING.md).
export function writeNodeSystemLevel(file: string) {
  const descriptor = path.resolve(import.meta.dirname, "../../docker/system-level.json");
  const { level } = JSON.parse(fs.readFileSync(descriptor, "utf8"));
  if (!Number.isSafeInteger(level) || level < 1) throw new Error("Missing Docker system level");
  fs.writeFileSync(file, String(level) + "\n", { flag: "wx" });
}

export function dockerNodeSystemLevel() {
  let directory: string | undefined;
  return {
    mount() {
      directory = fs.mkdtempSync(path.join(os.tmpdir(), "node-level-"));
      const file = path.join(directory, "system-level");
      writeNodeSystemLevel(file);
      return ["-v", file + ":/opt/autobyteus/system-level:ro"];
    },
    dispose() {
      if (directory) fs.rmSync(directory, { recursive: true, force: true });
    },
  };
}
