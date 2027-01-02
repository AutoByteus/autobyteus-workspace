import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { expect, it } from "vitest";
import { projectFolderOf } from "../../../src/application-bundles/utils/application-project-folder.js";

it("matches only the nearest enclosing source manifest with this id", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "app-source-"));
  try {
    const source = path.join(root, "A new app");
    const out = path.join(source, "out");
    const pkg = path.join(out, "bundle");
    fs.mkdirSync(pkg, { recursive: true });
    const write = (dir: string, value: string) => fs.writeFileSync(path.join(dir, "application.json"), value);
    write(pkg, '{"id":"demo"}');
    write(out, "{");
    write(root, '{"id":"other"}');
    expect(projectFolderOf(pkg, "demo")).toBeNull();
    write(source, '{"id":"demo"}');
    write(root, '{"id":"demo"}');
    expect(projectFolderOf(pkg, "demo")).toBe(source);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
