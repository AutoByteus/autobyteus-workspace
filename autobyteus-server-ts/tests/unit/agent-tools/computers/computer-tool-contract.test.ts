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
  parseStopComputerInput,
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

const manifestOf = (name: string) => COMPUTER_TOOL_MANIFESTS.find((manifest) => manifest.name === name)!;

describe("the computer tools' manifest", () => {
  it("has exactly create_computer, run_in_computer, stop_computer, destroy_computer and list_computers", () => {
    expect(COMPUTER_TOOL_MANIFESTS.map((manifest) => manifest.name))
      .toEqual(["create_computer", "run_in_computer", "stop_computer", "destroy_computer", "list_computers"]);
  });

  it("offers `autobyteus` as an object with agentPackages, an optional name, and no lifetime", () => {
    const schema = manifestOf("create_computer").parameterSchema.toJsonSchema() as {
      properties: Record<string, { type: string; properties?: Record<string, unknown>; required?: string[] }>; required?: string[];
    };
    expect(Object.keys(schema.properties).sort()).toEqual(["autobyteus", "name", "sharedFolders"]);
    expect(schema.properties.name!.type).toBe("string");
    expect(schema.properties.autobyteus!.type).toBe("object");
    expect(Object.keys(schema.properties.autobyteus!.properties ?? {})).toEqual(["agentPackages"]);
    expect(schema.required ?? []).toEqual([]);
  });

  it("tells the agent the idle rule and what happens after it", () => {
    const create = manifestOf("create_computer").description;
    expect(create).toContain("removed after 30 minutes without use");
    expect(create).toContain("COMPUTER_NOT_FOUND");
    expect(create).not.toMatch(/lifetime/i);
    expect(create).toContain("COMPUTER_SHARED_FOLDER_NOT_LISTED");
    expect(manifestOf("run_in_computer").description).toContain("timedOut");
    expect(manifestOf("run_in_computer").description).toContain("computerName");
    expect(manifestOf("list_computers").description).toContain("never delete");
  });

  it("tells the agent when a computer stays, that only the user deletes it, and when it cannot be stopped (autobyteus-910)", () => {
    const create = manifestOf("create_computer").description;
    expect(create).toContain("name (optional): a computer that stays");
    expect(create).toContain("at most 8 can stay");
    expect(create).toContain("Only the user deletes it");
    const stop = manifestOf("stop_computer");
    expect(stop.description).toContain("COMPUTER_IN_USE");
    expect(stop.description).toContain("A temporary computer is not stopped");
    const schema = stop.parameterSchema.toJsonSchema() as { properties: Record<string, unknown>; required?: string[] };
    expect(Object.keys(schema.properties).sort()).toEqual(["computerId", "computerName"]);
    expect(schema.required ?? []).toEqual([]);
  });
});

describe("parsing the arguments", () => {
  it("create: a name makes a computer that stays, trimmed, and only a plain one (autobyteus-910)", () => {
    expect(parseCreateComputerInput({ name: " Marketing computer " })).toEqual({ name: "Marketing computer", sharedFolders: [], autobyteus: null });
    expect(parseCreateComputerInput({ name: null, autobyteus: null })).toEqual({ name: null, sharedFolders: [], autobyteus: null });
    for (const name of ["", "  ", 7, ["a"]]) refusedWith(() => parseCreateComputerInput({ name }), /name must be a non-empty string/);
    refusedWith(() => parseCreateComputerInput({ name: "Books", autobyteus: { agentPackages: ["/pkg"] } }),
      /^A computer with a name is a plain one: leave out autobyteus, or leave out name for a temporary computer with AutoByteus\.$/);
  });

  it("stop: exactly one of computerId and computerName, and nothing else (autobyteus-910)", () => {
    expect(parseStopComputerInput({ computerId: " cmp_1 " })).toEqual({ selector: { computerId: "cmp_1" } });
    expect(parseStopComputerInput({ computerName: " Books " })).toEqual({ selector: { computerName: "Books" } });
    refusedWith(() => parseStopComputerInput({}), /exactly one of computerId and computerName/);
    refusedWith(() => parseStopComputerInput({ computerId: "cmp_1", computerName: "Books" }), /exactly one of computerId and computerName/);
    refusedWith(() => parseStopComputerInput({ computerName: " " }), /computerName must be a non-empty string/);
    refusedWith(() => parseStopComputerInput({ computerId: "cmp_1", force: true }), /Unsupported argument 'force'/);
  });

  it("create: a plain computer by default; `autobyteus` makes one with AutoByteus", () => {
    expect(parseCreateComputerInput({})).toEqual({ name: null, sharedFolders: [], autobyteus: null });
    expect(parseCreateComputerInput({ sharedFolders: [{ path: "/data/articles", name: "articles" }], autobyteus: { agentPackages: [" /pkg/writer "] } }))
      .toEqual({ name: null, sharedFolders: [{ path: "/data/articles", name: "articles" }], autobyteus: { agentPackages: ["/pkg/writer"] } });
    expect(parseCreateComputerInput({ sharedFolders: [{ name: " Tax 2025 " }] })).toEqual({ name: null, sharedFolders: [{ name: "Tax 2025" }], autobyteus: null });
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
      .toEqual({ name: null, sharedFolders: [{ path: "/data/articles", name: "articles" }], autobyteus: { agentPackages: ["/pkg/writer"] } });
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
