import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { DisabledSkillsStore } from "../../../src/skills/disabled-skills-store.js";

describe("DisabledSkillsStore", () => {
  let tempDir: string;
  let storePath: string;
  const storedNames = (): unknown => JSON.parse(fs.readFileSync(storePath, "utf-8"));

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "autobyteus-disabled-"));
    storePath = path.join(tempDir, "disabled_skills.json");
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("starts empty", () => {
    const store = new DisabledSkillsStore(storePath);
    expect(store.isDisabled("canvas-design")).toBe(false);
  });

  it("adds disabled skills", () => {
    const store = new DisabledSkillsStore(storePath);
    store.add("canvas-design");
    expect(store.isDisabled("canvas-design")).toBe(true);
  });

  it("adds multiple skills", () => {
    const store = new DisabledSkillsStore(storePath);
    store.add("skill-a");
    store.add("skill-b");
    store.add("skill-c");

    expect(storedNames()).toEqual(["skill-a", "skill-b", "skill-c"]);
  });

  it("is idempotent on duplicate add", () => {
    const store = new DisabledSkillsStore(storePath);
    store.add("canvas-design");
    store.add("canvas-design");
    expect(storedNames()).toEqual(["canvas-design"]);
  });

  it("removes disabled skills", () => {
    const store = new DisabledSkillsStore(storePath);
    store.add("canvas-design");
    store.remove("canvas-design");
    expect(store.isDisabled("canvas-design")).toBe(false);
    expect(storedNames()).toEqual([]);
  });

  it("removes non-existent skills safely", () => {
    const store = new DisabledSkillsStore(storePath);
    store.add("canvas-design");
    store.remove("nonexistent");
    expect(storedNames()).toEqual(["canvas-design"]);
  });

  it("reports disabled status correctly", () => {
    const store = new DisabledSkillsStore(storePath);
    store.add("canvas-design");
    expect(store.isDisabled("canvas-design")).toBe(true);
    expect(store.isDisabled("some-skill")).toBe(false);
  });

  it("persists across instances", () => {
    const store1 = new DisabledSkillsStore(storePath);
    store1.add("skill-a");
    store1.add("skill-b");

    const store2 = new DisabledSkillsStore(storePath);
    expect(store2.isDisabled("skill-a")).toBe(true);
    expect(store2.isDisabled("skill-b")).toBe(true);
  });

  it("handles corrupted file gracefully", () => {
    fs.writeFileSync(storePath, "not valid json {{{");
    const store = new DisabledSkillsStore(storePath);
    store.add("canvas-design");
    expect(storedNames()).toEqual(["canvas-design"]);
  });

  it("creates file on first add", () => {
    expect(fs.existsSync(storePath)).toBe(false);
    const store = new DisabledSkillsStore(storePath);
    store.add("canvas-design");
    expect(fs.existsSync(storePath)).toBe(true);
    const content = JSON.parse(fs.readFileSync(storePath, "utf-8"));
    expect(content).toContain("canvas-design");
  });
});
