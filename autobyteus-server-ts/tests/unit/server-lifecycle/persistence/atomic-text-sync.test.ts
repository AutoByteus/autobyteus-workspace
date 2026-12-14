import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { writeAtomicTextSync } from "../../../../src/persistence/file/atomic-text-sync.js";
import { writeAtomicJsonSync } from "../../../../src/persistence/file/atomic-json-sync.js";

describe("atomic file writes", () => {
  let folder: string;
  beforeEach(() => { folder = fs.mkdtempSync(path.join(os.tmpdir(), "atomic-text-")); });
  afterEach(() => { fs.rmSync(folder, { recursive: true, force: true }); });

  it("writes the text with exactly the given mode and leaves no temporary file", () => {
    const destination = path.join(folder, "shim");
    writeAtomicTextSync(destination, "#!/bin/sh\nexit 0\n", 0o755);
    expect(fs.readFileSync(destination, "utf8")).toBe("#!/bin/sh\nexit 0\n");
    expect(fs.statSync(destination).mode & 0o777).toBe(0o755);
    expect(fs.readdirSync(folder)).toEqual(["shim"]);
  });

  it("replaces an existing file and takes the new mode", () => {
    const destination = path.join(folder, "shim");
    fs.writeFileSync(destination, "old", { mode: 0o600 });
    writeAtomicTextSync(destination, "new", 0o755);
    expect(fs.readFileSync(destination, "utf8")).toBe("new");
    expect(fs.statSync(destination).mode & 0o777).toBe(0o755);
  });

  it("removes its temporary file when the rename fails", () => {
    const destination = path.join(folder, "taken");
    fs.mkdirSync(path.join(destination, "child"), { recursive: true });
    expect(() => writeAtomicTextSync(destination, "x", 0o644)).toThrow();
    expect(fs.readdirSync(folder)).toEqual(["taken"]);
  });

  it("keeps the JSON write's format and private mode", () => {
    const destination = path.join(folder, "state.json");
    writeAtomicJsonSync(destination, { a: 1 });
    expect(fs.readFileSync(destination, "utf8")).toBe('{\n  "a": 1\n}\n');
    expect(fs.statSync(destination).mode & 0o777).toBe(0o600);
  });
});
