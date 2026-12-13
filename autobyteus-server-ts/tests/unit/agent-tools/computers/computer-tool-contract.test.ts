/**
 * autobyteus-739 data-contract §1, autobyteus-808 C-F: the computer tools' one manifest. Names (with list_computers), the
 * `autobyteus` option (an object), no lifetime, folders by listed name, a computer by ID or by the user's name for it,
 * the refusal codes, and the descriptions an agent reads (the idle rule and COMPUTER_NOT_FOUND after it).
 */
import { describe, expect, it } from "vitest";
import {
  ComputerToolArgumentError,
  parseCreateComputerInput,
  parseDestroyComputerInput,
  parseListComputersInput,
  parseRunInComputerInput,
} from "../../../../src/agent-tools/computers/computer-tool-contract.js";
import { COMPUTER_TOOL_MANIFESTS, computerToolError } from "../../../../src/agent-tools/computers/computer-tool-manifest.js";
import { ComputerRefusal } from "../../../../src/computers/computer-refusal.js";

const refusedWith = (parse: () => unknown, message: RegExp) => {
  let caught: unknown = null;
  try { parse(); } catch (error) { caught = error; }
  expect(caught).toBeInstanceOf(ComputerToolArgumentError);
  expect((caught as ComputerToolArgumentError).code).toBe("COMPUTER_ARGUMENT_INVALID");
  expect((caught as Error).message).toMatch(message);
};

describe("the computer tools' manifest", () => {
  it("has exactly create_computer, run_in_computer, destroy_computer and list_computers", () => {
    expect(COMPUTER_TOOL_MANIFESTS.map((manifest) => manifest.name)).toEqual(["create_computer", "run_in_computer", "destroy_computer", "list_computers"]);
  });

  it("offers `autobyteus` as an object with agentPackages, and no lifetime", () => {
    const schema = COMPUTER_TOOL_MANIFESTS[0].parameterSchema.toJsonSchema() as {
      properties: Record<string, { type: string; properties?: Record<string, unknown>; required?: string[] }>; required?: string[];
    };
    expect(Object.keys(schema.properties).sort()).toEqual(["autobyteus", "sharedFolders"]);
    expect(schema.properties.autobyteus!.type).toBe("object");
    expect(Object.keys(schema.properties.autobyteus!.properties ?? {})).toEqual(["agentPackages"]);
    expect(schema.required ?? []).toEqual([]);
  });

  it("tells the agent the idle rule and what happens after it", () => {
    const create = COMPUTER_TOOL_MANIFESTS[0].description;
    expect(create).toContain("removed after 30 minutes without use");
    expect(create).toContain("COMPUTER_NOT_FOUND");
    expect(create).not.toMatch(/lifetime/i);
    expect(create).toContain("COMPUTER_SHARED_FOLDER_NOT_LISTED");
    expect(COMPUTER_TOOL_MANIFESTS[1].description).toContain("timedOut");
    expect(COMPUTER_TOOL_MANIFESTS[1].description).toContain("computerName");
    expect(COMPUTER_TOOL_MANIFESTS[3].description).toContain("never delete");
  });
});

describe("parsing the arguments", () => {
  it("create: a plain computer by default; `autobyteus` makes one with AutoByteus", () => {
    expect(parseCreateComputerInput({})).toEqual({ sharedFolders: [], autobyteus: null });
    expect(parseCreateComputerInput({ sharedFolders: [{ path: "/data/articles", name: "articles" }], autobyteus: { agentPackages: [" /pkg/writer "] } }))
      .toEqual({ sharedFolders: [{ path: "/data/articles", name: "articles" }], autobyteus: { agentPackages: ["/pkg/writer"] } });
    expect(parseCreateComputerInput({ sharedFolders: [{ name: " Tax 2025 " }] })).toEqual({ sharedFolders: [{ name: "Tax 2025" }], autobyteus: null });
  });

  it("create: refuses an unknown argument (no alias for the old lifetime or packages), and a bad `autobyteus`", () => {
    refusedWith(() => parseCreateComputerInput({ lifetimeMinutes: 60 }), /Unsupported argument 'lifetimeMinutes'/);
    refusedWith(() => parseCreateComputerInput({ agentPackages: ["/pkg"] }), /Unsupported argument 'agentPackages'/);
    refusedWith(() => parseCreateComputerInput({ autobyteus: { agentPackages: [] } }), /autobyteus.agentPackages must be a non-empty list/);
    refusedWith(() => parseCreateComputerInput({ autobyteus: { agentPackages: ["/pkg"], image: "x" } }), /Unsupported argument 'image'/);
    refusedWith(() => parseCreateComputerInput({ autobyteus: ["/pkg"] }), /autobyteus must be an object/);
    refusedWith(() => parseCreateComputerInput({ sharedFolders: [{ path: "/x" }] }), /sharedFolders must be a list of \{name\} or \{path, name\}/);
    refusedWith(() => parseCreateComputerInput({ sharedFolders: [{ name: "x", path: "/x", writable: true }] }), /sharedFolders must be a list/);
    refusedWith(() => parseCreateComputerInput(null), /Arguments must be an object/);
  });

  it("create and run: a list or object written as JSON text is the list or object it spells (autobyteus-88)", () => {
    expect(parseCreateComputerInput({ sharedFolders: '[{"path":"/data/articles","name":"articles"}]', autobyteus: '{"agentPackages":[" /pkg/writer "]}' }))
      .toEqual({ sharedFolders: [{ path: "/data/articles", name: "articles" }], autobyteus: { agentPackages: ["/pkg/writer"] } });
    expect(parseRunInComputerInput({ computerId: "cmp_0a1b2c3d4e", argv: '["bash","-lc","ls"]' }))
      .toEqual({ selector: { computerId: "cmp_0a1b2c3d4e" }, argv: ["bash", "-lc", "ls"], timeoutSeconds: null });
    // Other text is refused as before.
    refusedWith(() => parseRunInComputerInput({ computerId: "cmp_1", argv: "ls" }), /argv must be a non-empty list/);
    refusedWith(() => parseRunInComputerInput({ computerId: "cmp_1", argv: "" }), /argv must be a non-empty list/);
    refusedWith(() => parseRunInComputerInput({ computerId: "cmp_1", argv: "{}" }), /argv must be a non-empty list/);
    refusedWith(() => parseCreateComputerInput({ sharedFolders: "articles" }), /sharedFolders must be a list of \{name\} or \{path, name\}/);
    refusedWith(() => parseCreateComputerInput({ autobyteus: '["/pkg"]' }), /autobyteus must be an object/);
  });

  it("run and destroy: exactly one of computerId and computerName, argv and an optional whole timeout", () => {
    expect(parseRunInComputerInput({ computerId: "cmp_0a1b2c3d4e", argv: ["ls"] })).toEqual({ selector: { computerId: "cmp_0a1b2c3d4e" }, argv: ["ls"], timeoutSeconds: null });
    expect(parseRunInComputerInput({ computerName: " Books ", argv: ["ls"] })).toEqual({ selector: { computerName: "Books" }, argv: ["ls"], timeoutSeconds: null });
    refusedWith(() => parseRunInComputerInput({ argv: ["ls"] }), /exactly one of computerId and computerName/);
    refusedWith(() => parseRunInComputerInput({ computerId: "cmp_1", computerName: "Books", argv: ["ls"] }), /exactly one of computerId and computerName/);
    refusedWith(() => parseRunInComputerInput({ computerName: " ", argv: ["ls"] }), /computerName must be a non-empty string/);
    expect(parseRunInComputerInput({ computerId: "cmp_0a1b2c3d4e", argv: ["sleep", "5"], timeoutSeconds: 10 }).timeoutSeconds).toBe(10);
    refusedWith(() => parseRunInComputerInput({ sandboxId: "sbx_1", argv: ["ls"] }), /Unsupported argument 'sandboxId'/);
    refusedWith(() => parseRunInComputerInput({ computerId: "cmp_1", argv: ["ls"], timeoutSeconds: 1.5 }), /whole number/);
    refusedWith(() => parseRunInComputerInput({ computerId: "cmp_1", argv: [] }), /argv must be a non-empty list/);
    expect(parseDestroyComputerInput({ computerId: " cmp_1 " })).toEqual({ computerId: "cmp_1" });
    refusedWith(() => parseDestroyComputerInput({}), /computerId must be a non-empty string/);
  });

  it("list: no arguments", () => {
    expect(parseListComputersInput({})).toEqual({});
    expect(parseListComputersInput(undefined)).toEqual({});
    refusedWith(() => parseListComputersInput({ all: true }), /Unsupported argument 'all'/);
  });
});

describe("computerToolError", () => {
  it("keeps a refusal's code and names anything else COMPUTER_TOOL_FAILED", () => {
    expect(computerToolError(new ComputerRefusal("COMPUTER_NOT_FOUND", "gone"))).toEqual({ error: { code: "COMPUTER_NOT_FOUND", message: "gone" } });
    expect(computerToolError(new ComputerToolArgumentError("bad"))).toEqual({ error: { code: "COMPUTER_ARGUMENT_INVALID", message: "bad" } });
    expect(computerToolError(new Error("boom"))).toEqual({ error: { code: "COMPUTER_TOOL_FAILED", message: "boom" } });
  });
});
