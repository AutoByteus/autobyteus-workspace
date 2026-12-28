/**
 * autobyteus-770 C-1: the one availability rule of a catalog entry on this node, in its order (a contract this
 * AutoByteus does not support, then a node in a container where the entry needs the computer's own network or its role
 * needs this computer, then no build for the platform, then what the entry requires of the computer (autobyteus-94)), and
 * its local part `roleUnavailableReason`.
 */
import { describe, expect, it } from "vitest";
import { notAvailableText, roleUnavailableReason, unavailableReason } from "../../../src/extensions/domain/extension-availability.js";
import {
  readExtensionCatalogEntry,
  SUPPORTED_CONTRACT_VERSIONS,
  type ExtensionCatalogEntry,
} from "../../../src/extensions/domain/extension-description.js";
import type { UserDesktop } from "../../../src/extensions/domain/extension-requirements.js";

const entry = (overrides: Partial<ExtensionCatalogEntry> = {}): ExtensionCatalogEntry => ({
  id: "computer-engine", name: "Computer Engine", description: "Runs computers.", version: "1.0.0", contractVersion: 4,
  offeredOn: "desktop-node", platforms: ["darwin-arm64"], translations: null, provides: "computer-engine", networkKind: null,
  needsHostNetwork: false, needsThisComputer: false, agentTools: [], ownerRun: false, requires: null, packageUrl: "https://example.test/computer-engine.tgz", sha256: "0".repeat(64), ...overrides,
});
const NEWER_CONTRACT_VERSION = Math.max(...SUPPORTED_CONTRACT_VERSIONS) + 1;
const MAC = { platform: "darwin-arm64", runsInContainer: false, userDesktop: null };
const CONTAINER = { platform: "linux-arm64", runsInContainer: true, userDesktop: null };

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
  const read = (contractVersion: number): ExtensionCatalogEntry => readExtensionCatalogEntry({ ...entry(), requires: undefined, contractVersion });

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
  const read = (contractVersion: number): ExtensionCatalogEntry => readExtensionCatalogEntry({ ...entry(), requires: undefined, id: "desktop-control",
    provides: undefined, contractVersion, needsThisComputer: true, offeredOn: "every-node", platforms: ["linux-x64"] });

  it("is not available in a container, and is available outside one", () => {
    expect(read(8).needsThisComputer).toBe(true);
    expect(unavailableReason(read(8), { platform: "linux-x64", runsInContainer: true, userDesktop: null })).toBe("container");
    expect(unavailableReason(read(8), { platform: "linux-x64", runsInContainer: false, userDesktop: null })).toBeNull();
  });

  it("says nothing below contract 8, where a released node did not read it", () => {
    expect(read(7).needsThisComputer).toBe(false);
  });
});

describe("the Shared File System's role (autobyteus-834, contract 5)", () => {
  const read = (contractVersion: number): ExtensionCatalogEntry =>
    readExtensionCatalogEntry({ ...entry(), requires: undefined, provides: "shared-file-system", contractVersion });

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
    readExtensionCatalogEntry({ ...entry(), requires: undefined, provides, contractVersion, ownerRun: true });

  it("is what a version-6 private-network package says; an older contract or another role says nothing", () => {
    expect(read(6).ownerRun).toBe(true);
    expect(unavailableReason(read(6), MAC)).toBeNull();
    expect(read(5).ownerRun).toBe(false);
    expect(read(6, "computer-engine").ownerRun).toBe(false);
    expect(readExtensionCatalogEntry({ ...entry(), requires: undefined, provides: "private-network", contractVersion: 6, ownerRun: "yes" }).ownerRun).toBe(false);
  });
});

describe("what the entry requires of the computer (autobyteus-94)", () => {
  const needs = (requires: unknown, overrides: Record<string, unknown> = {}): ExtensionCatalogEntry => readExtensionCatalogEntry({
    ...entry(), id: "desktop-control", provides: undefined, contractVersion: 8, needsThisComputer: true,
    offeredOn: "every-node", platforms: ["linux-x64", "darwin-arm64"], requires, ...overrides,
  });
  const GNOME_48 = { desktop: [{ name: "GNOME", session: "wayland", minVersion: "48" }] };
  const KDE = { name: "KDE", version: null, session: "wayland" };
  const linux = (userDesktop: UserDesktop | null, runsInContainer = false) => ({ platform: "linux-x64", runsInContainer, userDesktop });

  it("comes after the other reasons: a newer contract, a container and a missing build are named first", () => {
    expect(unavailableReason(needs(GNOME_48, { contractVersion: NEWER_CONTRACT_VERSION }), linux(KDE))).toBe("newerAutoByteus");
    expect(unavailableReason(needs(GNOME_48), linux(null, true))).toBe("container");
    expect(unavailableReason(needs(GNOME_48), { platform: "linux-arm64", runsInContainer: false, userDesktop: KDE })).toBe("platform");
    expect(unavailableReason(needs(GNOME_48), linux(KDE))).toBe("desktop");
  });

  it("is read at every contract version, and says nothing about desktops on macOS", () => {
    expect(unavailableReason(needs(GNOME_48, { contractVersion: 1 }), linux(KDE))).toBe("desktop");
    expect(unavailableReason(needs(GNOME_48), MAC)).toBeNull();
  });

  it("something it needs that this AutoByteus does not know asks for a newer one, on macOS too", () => {
    expect(unavailableReason(needs({ ...GNOME_48, memoryGb: 8 }), linux(KDE))).toBe("newerAutoByteus");
    expect(unavailableReason(needs({ memoryGb: 8 }), MAC)).toBe("newerAutoByteus");
  });

  it("is refused in words that say what it needs and what this computer runs", () => {
    const older = { name: "GNOME", version: "46.0", session: "wayland" };
    expect(notAvailableText("desktop", needs(GNOME_48), linux(older)))
      .toBe("Computer Engine works on GNOME 48 or newer with Wayland. This computer runs GNOME 46.0 with Wayland.");
    expect(notAvailableText("desktop", needs(GNOME_48), linux(null)))
      .toBe("Computer Engine works on GNOME 48 or newer with Wayland. AutoByteus does not see a desktop here.");
  });
});
