/**
 * autobyteus-770 C-1: the one availability rule of a catalog entry on this node, in its order (a contract this
 * AutoByteus does not support, then a node in a container where the entry needs the computer's own network or its role
 * needs this computer, then no build for the platform), and its local part `roleUnavailableReason`.
 */
import { describe, expect, it } from "vitest";
import { roleUnavailableReason, unavailableReason } from "../../../src/extensions/domain/extension-availability.js";
import {
  readExtensionCatalogEntry,
  SUPPORTED_CONTRACT_VERSIONS,
  type ExtensionCatalogEntry,
} from "../../../src/extensions/domain/extension-description.js";

const entry = (overrides: Partial<ExtensionCatalogEntry> = {}): ExtensionCatalogEntry => ({
  id: "computer-engine", name: "Computer Engine", description: "Runs computers.", version: "1.0.0", contractVersion: 4,
  offeredOn: "desktop-node", platforms: ["darwin-arm64"], translations: null, provides: "computer-engine", networkKind: null,
  needsHostNetwork: false, needsThisComputer: false, agentTools: [], ownerRun: false, packageUrl: "https://example.test/computer-engine.tgz", sha256: "0".repeat(64), ...overrides,
});
const NEWER_CONTRACT_VERSION = Math.max(...SUPPORTED_CONTRACT_VERSIONS) + 1;
const MAC = { platform: "darwin-arm64", runsInContainer: false };
const CONTAINER = { platform: "linux-arm64", runsInContainer: true };

describe("roleUnavailableReason", () => {
  it("the Computer Engine's role in a container is `container`; outside one, or another role or none, is null", () => {
    expect(roleUnavailableReason("computer-engine", CONTAINER)).toBe("container");
    expect(roleUnavailableReason("computer-engine", MAC)).toBeNull();
    expect(roleUnavailableReason("private-network", CONTAINER)).toBeNull();
    expect(roleUnavailableReason(null, CONTAINER)).toBeNull();
  });
});

describe("unavailableReason", () => {
  it("available: a supported contract, not in a container, a build for this platform", () => {
    expect(unavailableReason(entry(), MAC)).toBeNull();
    expect(unavailableReason(entry({ provides: null, contractVersion: 1, platforms: ["linux-arm64"] }), CONTAINER)).toBeNull();
  });

  it("newerAutoByteus comes first, then container, then platform", () => {
    expect(unavailableReason(entry({ contractVersion: NEWER_CONTRACT_VERSION, platforms: ["other-os"] }), CONTAINER)).toBe("newerAutoByteus");
    expect(unavailableReason(entry({ platforms: ["other-os"] }), CONTAINER)).toBe("container");
    expect(unavailableReason(entry({ platforms: ["other-os"] }), MAC)).toBe("platform");
  });

  it("container: the computer's own network (autobyteus-736) or the Computer Engine's role", () => {
    const vpn = entry({ provides: "private-network", contractVersion: 2, networkKind: "routed", needsHostNetwork: true, platforms: ["linux-arm64"] });
    expect(unavailableReason(vpn, CONTAINER)).toBe("container");
    expect(unavailableReason({ ...vpn, needsHostNetwork: false }, CONTAINER)).toBeNull();
    expect(unavailableReason(entry({ platforms: ["linux-arm64"] }), CONTAINER)).toBe("container");
  });
});

describe("the Computer Engine's contract version (autobyteus-808 SR-027, C-2)", () => {
  const read = (contractVersion: number): ExtensionCatalogEntry => readExtensionCatalogEntry({ ...entry(), contractVersion });

  it("a version-4 engine is available here and provides the role", () => {
    expect(read(4).provides).toBe("computer-engine");
    expect(unavailableReason(read(4), MAC)).toBeNull();
  });

  it("a version-3 description naming `computer-engine` provides no role, as the released apps' engine would", () => {
    expect(read(3).provides).toBeNull();
    expect(read(2).provides).toBeNull();
  });

  it("a contract newer than this app supports needs a newer AutoByteus", () => {
    expect(unavailableReason(read(NEWER_CONTRACT_VERSION), MAC)).toBe("newerAutoByteus");
  });
});

describe("an extension that needs this computer itself (contract 8)", () => {
  const read = (contractVersion: number): ExtensionCatalogEntry => readExtensionCatalogEntry({ ...entry(), id: "desktop-control",
    provides: undefined, contractVersion, needsThisComputer: true, offeredOn: "every-node", platforms: ["linux-x64"] });

  it("is not available in a container, and is available outside one", () => {
    expect(read(8).needsThisComputer).toBe(true);
    expect(unavailableReason(read(8), { platform: "linux-x64", runsInContainer: true })).toBe("container");
    expect(unavailableReason(read(8), { platform: "linux-x64", runsInContainer: false })).toBeNull();
  });

  it("says nothing below contract 8, where a released node did not read it", () => {
    expect(read(7).needsThisComputer).toBe(false);
  });
});

describe("the Shared File System's role (autobyteus-834, contract 5)", () => {
  const read = (contractVersion: number): ExtensionCatalogEntry =>
    readExtensionCatalogEntry({ ...entry(), provides: "shared-file-system", contractVersion });

  it("a version-5 description provides the role; a version-4 one naming it provides none", () => {
    expect(read(5).provides).toBe("shared-file-system");
    expect(unavailableReason(read(5), MAC)).toBeNull();
    expect(read(4).provides).toBeNull();
  });

  it("needs this computer itself: not available in a container", () => {
    expect(roleUnavailableReason("shared-file-system", CONTAINER)).toBe("container");
    expect(unavailableReason(read(5), CONTAINER)).toBe("container");
  });
});

describe("a network its owner makes (autobyteus-945, contract 6)", () => {
  const read = (contractVersion: number, provides = "private-network"): ExtensionCatalogEntry =>
    readExtensionCatalogEntry({ ...entry(), provides, contractVersion, ownerRun: true });

  it("is what a version-6 private-network package says; an older contract or another role says nothing", () => {
    expect(read(6).ownerRun).toBe(true);
    expect(unavailableReason(read(6), MAC)).toBeNull();
    expect(read(5).ownerRun).toBe(false);
    expect(read(6, "computer-engine").ownerRun).toBe(false);
    expect(readExtensionCatalogEntry({ ...entry(), provides: "private-network", contractVersion: 6, ownerRun: "yes" }).ownerRun).toBe(false);
  });
});
