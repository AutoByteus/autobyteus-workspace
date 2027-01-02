import { describe, expect, it } from "vitest";
import {
  asArray,
  asNonEmptyRawString,
  asObject,
  asString,
} from "../../../../../src/runtime-management/claude/client/claude-sdk-values.js";

describe("Claude SDK value readers", () => {
  it("reads an object, and answers null for an array or another kind", () => {
    const value = { type: "text" };
    expect(asObject(value)).toBe(value);
    for (const other of [[value], null, undefined, "text", 1]) expect(asObject(other)).toBeNull();
  });

  it("reads a trimmed string, and answers null for a blank or another kind", () => {
    expect(asString(" opus ")).toBe("opus");
    for (const other of ["", "  ", null, 1]) expect(asString(other)).toBeNull();
  });

  it("reads a raw string with its spaces, and answers null for an empty one or another kind", () => {
    expect(asNonEmptyRawString(" \n")).toBe(" \n");
    for (const other of ["", null, 1]) expect(asNonEmptyRawString(other)).toBeNull();
  });

  it("reads an array, and answers an empty one for another kind", () => {
    const value = [1];
    expect(asArray(value)).toBe(value);
    for (const other of [{ length: 1 }, null, "text"]) expect(asArray(other)).toEqual([]);
  });
});
