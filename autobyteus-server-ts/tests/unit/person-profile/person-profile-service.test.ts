import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PersonProfileStore } from "../../../src/person-profile/person-profile-store.js";
import { PersonProfileService, personProfileFilePath } from "../../../src/person-profile/person-profile-service.js";

// autobyteus-674 S-1 (REQ-001, AC-001): the person's picture, per node, in `<app data>/person-profile.json`.
describe("PersonProfileService", () => {
  let appData = "";
  let service: PersonProfileService;
  const file = () => personProfileFilePath(appData);
  const stored = () => JSON.parse(fs.readFileSync(file(), "utf8"));

  beforeEach(() => {
    appData = fs.mkdtempSync(path.join(os.tmpdir(), "person-profile-"));
    service = new PersonProfileService(new PersonProfileStore(file));
  });
  afterEach(() => { vi.restoreAllMocks(); fs.rmSync(appData, { recursive: true, force: true }); });

  it("has no picture until one is set (no file), and reads nothing else", () => {
    expect(service.getProfile()).toEqual({ avatarUrl: null });
    expect(fs.existsSync(file())).toBe(false);
  });

  it("stores the picture's address, trimmed, and reads it back; the write leaves no temporary file", () => {
    expect(service.setAvatar("  /rest/files/images/you.png  ")).toEqual({ avatarUrl: "/rest/files/images/you.png" });
    expect(stored()).toEqual({ avatarUrl: "/rest/files/images/you.png" });
    expect(new PersonProfileService(new PersonProfileStore(file)).getProfile()).toEqual({ avatarUrl: "/rest/files/images/you.png" });
    expect(fs.readdirSync(appData)).toEqual(["person-profile.json"]);
  });

  it.each([[null], [""], ["   "], [undefined]])("clears the picture for %j: the file holds nothing", (input) => {
    service.setAvatar("/rest/files/images/you.png");
    expect(service.setAvatar(input as string | null | undefined)).toEqual({ avatarUrl: null });
    expect(stored()).toEqual({});
    expect(service.getProfile()).toEqual({ avatarUrl: null });
  });

  it.each(["/rest/definition-avatars/agent/writer?v=0123456789ab", "http://127.0.0.1:1/rest/definition-avatars/agent_team/crew"])(
    "never stores a definition's package picture as the person's: %s clears (669's input rule)", (address) => {
      service.setAvatar("/rest/files/images/you.png");
      expect(service.setAvatar(address)).toEqual({ avatarUrl: null });
      expect(stored()).toEqual({});
    });

  it("reads a malformed or wrong-shaped file as no picture, with a warning, and the next save replaces it", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    fs.writeFileSync(file(), "not json");
    expect(service.getProfile()).toEqual({ avatarUrl: null });
    expect(warn).toHaveBeenCalled();
    fs.writeFileSync(file(), JSON.stringify({ avatarUrl: 42 }));
    expect(service.getProfile()).toEqual({ avatarUrl: null });
    service.setAvatar("/rest/files/images/you.png");
    expect(stored()).toEqual({ avatarUrl: "/rest/files/images/you.png" });
  });
});
