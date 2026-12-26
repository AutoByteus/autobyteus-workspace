/**
 * autobyteus-94: `requires` of an extension's description — which forms this AutoByteus knows, whether a desktop fits,
 * how versions compare, and the words of the refusal.
 */
import { describe, expect, it } from "vitest";
import {
  describesSameExtension,
  readExtensionCatalogEntry,
  readExtensionDescription,
} from "../../../src/extensions/domain/extension-description.js";
import {
  desktopRequirementText,
  readRequirements,
  unmetRequirement,
  type ExtensionRequirements,
  type UserDesktop,
} from "../../../src/extensions/domain/extension-requirements.js";
import { describeTestExtension } from "../../fixtures/extension-packages.js";

const GNOME_48 = { name: "GNOME", session: "wayland", minVersion: "48" } as const;
const read = (value: unknown): ExtensionRequirements => readRequirements(value)!;
const gnome = (version: string | null, session: string | null = "wayland"): UserDesktop => ({ name: "GNOME", version, session });
const KDE: UserDesktop = { name: "KDE", version: null, session: "wayland" };
const unmet = (value: unknown, userDesktop: UserDesktop | null, platform = "linux-x64") =>
  unmetRequirement(read(value), { platform, userDesktop });

describe("readRequirements", () => {
  it("reads Desktop Control's declaration; `session` and `minVersion` left out mean any", () => {
    expect(read({ desktop: [GNOME_48, { name: "KDE" }] })).toEqual({
      desktops: [GNOME_48, { name: "KDE", session: null, minVersion: null }], unknownDesktop: false, unknown: false,
    });
  });

  it("an absent field is null; an empty object needs nothing", () => {
    expect(readRequirements(undefined)).toBeNull();
    expect(read({})).toEqual({ desktops: [], unknownDesktop: false, unknown: false });
  });

  it.each([["null", null], ["a string", "GNOME"], ["a list", [GNOME_48]], ["a number", 8], ["another key", { memoryGb: 8 }]])(
    "%s is something this AutoByteus does not know it needs", (_name, value) => {
      expect(read(value)).toEqual({ desktops: [], unknownDesktop: false, unknown: true });
    });

  it.each([["not a list", { name: "GNOME" }], ["an empty list", []], ["a string", "GNOME"], ["null", null]])(
    "`desktop` that is %s is a form it does not know", (_name, desktop) => {
      expect(read({ desktop })).toEqual({ desktops: [], unknownDesktop: true, unknown: false });
    });

  it.each([
    ["has another key", { name: "KDE", plasma: 6 }],
    ["has no name", { session: "wayland" }],
    ["has an empty name", { name: "" }],
    ["names another session type", { name: "KDE", session: "mir" }],
    ["has a null session", { name: "KDE", session: null }],
    ["has a number as version", { name: "KDE", minVersion: 6 }],
    ["has a version that is not numbers with dots", { name: "KDE", minVersion: "6.x" }],
    ["is not an object", "KDE"],
  ])("a desktop that %s fits nothing, and the known one beside it is kept", (_name, other) => {
    expect(read({ desktop: [GNOME_48, other] })).toEqual({ desktops: [GNOME_48], unknownDesktop: true, unknown: false });
  });
});

describe("unmetRequirement", () => {
  it("is met by the desktop with that name, that session type and at least that version", () => {
    for (const version of ["48", "48.0", "50.1", "100.0"]) expect(unmet({ desktop: [GNOME_48] }, gnome(version))).toBeNull();
  });

  it.each([
    ["an older version", gnome("46.0")],
    ["a version that only sorts later as text", gnome("9.0")],
    ["another session type", gnome("50.1", "x11")],
    ["no session type", gnome("50.1", null)],
    ["a version that could not be read", gnome(null)],
    ["another desktop", KDE],
    ["a name that differs in case", { name: "Gnome", version: "50.1", session: "wayland" }],
    ["no desktop", null],
  ])("is not met by %s", (_name, userDesktop) => {
    expect(unmet({ desktop: [GNOME_48] }, userDesktop)).toBe("desktop");
  });

  it("compares versions number by number", () => {
    const needs = (minVersion: string) => ({ desktop: [{ name: "GNOME", minVersion }] });
    expect(unmet(needs("48.1"), gnome("48"))).toBe("desktop");
    expect(unmet(needs("48.1"), gnome("48.1"))).toBeNull();
    expect(unmet(needs("48.10"), gnome("48.9"))).toBe("desktop");
    expect(unmet(needs("48.0.0"), gnome("48"))).toBeNull();
  });

  it("is met when one of the named desktops fits", () => {
    expect(unmet({ desktop: [GNOME_48, { name: "KDE" }] }, KDE)).toBeNull();
  });

  it("asks for a newer AutoByteus when a desktop is named in an unknown form and no known one fits", () => {
    const value = { desktop: [GNOME_48, { name: "KDE", plasma: 6 }] };
    expect(unmet(value, KDE)).toBe("newerAutoByteus");
    expect(unmet(value, null)).toBe("newerAutoByteus");
    expect(unmet(value, gnome("50.1"))).toBeNull();
    expect(unmet({ desktop: [] }, gnome("50.1"))).toBe("newerAutoByteus");
  });

  it("asks for a newer AutoByteus for anything else it does not know, whatever the desktop", () => {
    expect(unmet({ desktop: [GNOME_48], memoryGb: 8 }, gnome("50.1"))).toBe("newerAutoByteus");
  });

  it("desktops say nothing outside Linux", () => {
    expect(unmet({ desktop: [GNOME_48] }, null, "darwin-arm64")).toBeNull();
    expect(unmet({ desktop: [] }, null, "darwin-arm64")).toBeNull();
    expect(unmet({ desktop: [GNOME_48] }, null, "linux-arm64")).toBe("desktop");
  });
});

describe("desktopRequirementText", () => {
  it("says what it works on and what this computer runs", () => {
    expect(desktopRequirementText(read({ desktop: [GNOME_48] }), KDE))
      .toBe("works on GNOME 48 or newer with Wayland. This computer runs KDE with Wayland.");
    expect(desktopRequirementText(read({ desktop: [GNOME_48] }), null))
      .toBe("works on GNOME 48 or newer with Wayland. AutoByteus does not see a desktop here.");
  });

  it("joins several desktops with `or`, and leaves out what is not said", () => {
    const needs = read({ desktop: [{ name: "GNOME", minVersion: "48" }, { name: "KDE", session: "x11" }] });
    expect(desktopRequirementText(needs, { name: "XFCE", version: null, session: "tty" }))
      .toBe("works on GNOME 48 or newer or KDE with X11. This computer runs XFCE.");
  });
});

describe("`requires` in a description", () => {
  const description = (requires?: unknown, contractVersion = 1) =>
    ({ ...describeTestExtension({ contractVersion }), ...(requires === undefined ? {} : { requires }) });
  const entry = (requires?: unknown) =>
    readExtensionCatalogEntry({ ...description(requires), packageUrl: "https://example.test/hello.tgz", sha256: "0".repeat(64) });

  it("is read at every contract version, and is null when absent", () => {
    expect(readExtensionDescription(description({ desktop: [GNOME_48] }, 1)).requires?.desktops).toEqual([GNOME_48]);
    expect(readExtensionDescription(description({ desktop: [GNOME_48] }, 99)).requires?.desktops).toEqual([GNOME_48]);
    expect(readExtensionDescription(description()).requires).toBeNull();
  });

  it("must be the same in the package and in the catalog entry", () => {
    const packaged = (requires?: unknown) => readExtensionDescription(description(requires));
    const reordered = { desktop: [{ minVersion: "48", session: "wayland", name: "GNOME" }] };
    expect(describesSameExtension(packaged(reordered), entry({ desktop: [GNOME_48] }))).toBe(true);
    expect(describesSameExtension(packaged({ desktop: [GNOME_48] }), entry())).toBe(false);
    expect(describesSameExtension(packaged(), entry({ desktop: [GNOME_48] }))).toBe(false);
    expect(describesSameExtension(packaged({ desktop: [GNOME_48] }), entry({ desktop: [{ ...GNOME_48, minVersion: "49" }] }))).toBe(false);
  });
});
