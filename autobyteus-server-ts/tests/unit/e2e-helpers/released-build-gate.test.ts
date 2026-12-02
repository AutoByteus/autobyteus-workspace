/**
 * The released-build gate of message-sender-upgrade.e2e.test.ts (autobyteus-697 I-4, FU-623-03): an unset or blank
 * setting is no build, so the file is skipped; a setting that names a file answers its real path, so the file runs.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { builtFileSetting } from "../../e2e/helpers/released-build-gate.js";

let folder = "";
afterEach(() => { if (folder) fs.rmSync(folder, { recursive: true, force: true }); folder = ""; });

describe("released-build gate", () => {
  it("is closed when the setting is unset, empty or blank, never the current folder", () => {
    expect(builtFileSetting(undefined)).toBe("");
    expect(builtFileSetting("")).toBe("");
    expect(builtFileSetting("   ")).toBe("");
  });

  it("is closed when the setting names nothing", () => {
    expect(builtFileSetting(path.join(os.tmpdir(), `no-such-build-${process.pid}`, "dist", "app.js"))).toBe("");
  });

  it("answers the real path of a file the setting names, trimmed", () => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), "released-build-gate-"));
    const app = path.join(folder, "app.js");
    fs.writeFileSync(app, "");
    expect(builtFileSetting(` ${app} `)).toBe(fs.realpathSync(app));
  });
});
