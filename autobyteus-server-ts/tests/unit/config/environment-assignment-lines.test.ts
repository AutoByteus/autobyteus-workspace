/**
 * The settings file's lines (autobyteus-705 REQ-002, AC-002): removing a setting restores the user's `.env` exactly.
 * Adding a setting follows the file's convention: with a final line ending, the new line gets one; without, an ending
 * goes before the new line, and removing that last line takes it back. Every other line keeps its own ending.
 */
import { describe, expect, it } from "vitest";
import {
  removeEnvironmentAssignment,
  upsertEnvironmentAssignment,
} from "../../../src/config/environment-assignment-lines.js";

const addThenRemove = (content: string) =>
  removeEnvironmentAssignment(upsertEnvironmentAssignment(content, "ADDED_SETTING", "on"), "ADDED_SETTING");

describe("environment assignment lines", () => {
  it.each([
    ["\\n, no final newline", "APP_ENV=development\nENABLE_REMOTE_COLLABORATION=false"],
    ["\\n, a final newline", "APP_ENV=development\nENABLE_REMOTE_COLLABORATION=false\n"],
    ["\\r\\n, no final newline", "APP_ENV=development\r\nENABLE_REMOTE_COLLABORATION=false"],
    ["\\r\\n, a final newline", "APP_ENV=development\r\nENABLE_REMOTE_COLLABORATION=false\r\n"],
    ["one line, no final newline", "APP_ENV=development"],
    ["an empty file", ""],
  ])("add then remove gives the original bytes (%s)", (_case, content) => {
    expect(addThenRemove(content)).toBe(content);
  });

  it("removes a file's last line without an ending together with the ending before it (as SIR-002's retired keys)", () => {
    const before = "APP_ENV=development\nHOST=http://127.0.0.1:1\nENABLE_REMOTE_COLLABORATION=false";
    const withKeys = "APP_ENV=development\nRETIRED_A=true\nHOST=http://127.0.0.1:1\nRETIRED_B=x\nENABLE_REMOTE_COLLABORATION=false\nRETIRED_C=false";
    const removed = ["RETIRED_A", "RETIRED_B", "RETIRED_C"].reduce(removeEnvironmentAssignment, withKeys);
    expect(removed).toBe(before);
  });

  it("removes a middle line with its own ending and keeps every other line's ending", () => {
    expect(removeEnvironmentAssignment("A=1\r\nB=2\nC=3", "B")).toBe("A=1\r\nC=3");
    expect(removeEnvironmentAssignment("A=1\nB=2\r\nC=3\n", "B")).toBe("A=1\nC=3\n");
  });

  it("keeps a final newline when the removed last line has its own ending", () => {
    expect(removeEnvironmentAssignment("A=1\nB=2\n", "B")).toBe("A=1\n");
  });

  it("empties a file whose only line is removed", () => {
    expect(removeEnvironmentAssignment("A=1", "A")).toBe("");
    expect(removeEnvironmentAssignment("A=1\n", "A")).toBe("");
  });

  it("appends a setting in the file's own convention", () => {
    expect(upsertEnvironmentAssignment("A=1\n", "B", "2")).toBe("A=1\nB=2\n");
    expect(upsertEnvironmentAssignment("A=1\r\n", "B", "2")).toBe("A=1\r\nB=2\r\n");
    expect(upsertEnvironmentAssignment("A=1", "B", "2")).toBe("A=1\nB=2");
    expect(upsertEnvironmentAssignment("A=1\r\nC=3", "B", "2")).toBe("A=1\r\nC=3\r\nB=2");
    expect(upsertEnvironmentAssignment("", "B", "2")).toBe("B=2");
  });

  it("replaces an existing setting in place with its own ending", () => {
    expect(upsertEnvironmentAssignment("A=1\r\nB=old\nC=3", "B", "2")).toBe("A=1\r\nB=2\nC=3");
  });

  describe("only the key's own line changes (AC-004)", () => {
    // Every kind of line a user writes: other keys, a comment, a blank line, an `export` line and quoted values, with
    // mixed endings. The key sits in the middle and as the last line.
    const lines = ["# my settings\r\n", "APP_ENV=development\n", "\n", "export LOG_LEVEL=info\r\n", "GREETING=\"hello world\"\n",
      "  INDENTED = 'kept as written'\n", "KEY=old\r\n", "TRAILING=last"];
    const others = lines.filter((line) => !line.startsWith("KEY="));
    const content = lines.join("");

    it("a set replaces only the key's line, keeping its ending", () => {
      expect(upsertEnvironmentAssignment(content, "KEY", "new")).toBe(content.replace("KEY=old\r\n", "KEY=new\r\n"));
    });

    it("a removal drops only the key's line", () => {
      expect(removeEnvironmentAssignment(content, "KEY")).toBe(others.join(""));
    });

    it("a set of a new key adds only its line, after the file's own last line", () => {
      const added = upsertEnvironmentAssignment(others.join(""), "KEY", "new");
      expect(added.startsWith(others.join(""))).toBe(true);
      expect(added.slice(others.join("").length)).toBe("\r\nKEY=new");
      expect(removeEnvironmentAssignment(added, "KEY")).toBe(others.join(""));
    });

    // The file's last line has no ending, so the separator before it is its own: it goes with the line (the inverse of
    // the append, REQ-002). Every other line is kept as written.
    it("a removal of the file's last line takes the separator before it, and keeps every other line", () => {
      expect(removeEnvironmentAssignment(content, "TRAILING")).toBe(lines.slice(0, -1).join("").replace(/\r\n$/, ""));
    });
  });

  it("leaves a file without the setting byte-identical", () => {
    expect(removeEnvironmentAssignment("A=1\r\nB=2", "C")).toBe("A=1\r\nB=2");
  });
});
