import { describe, expect, it } from "vitest";
import { APPLICATION_LISTING_ICON_MAX_LENGTH, ApplicationListingEntryError, applicationIdOf, isRunnableHere, readApplicationListingEntry } from "../../../src/application-packages/listing/application-listing-entry.js";
import { readApplicationListingSource, APPLICATIONS_LISTING_URL, APPLICATIONS_LISTING_PUBLIC_KEY_PEM } from "../../../src/application-packages/listing/application-listing-source.js";
import { TEST_ICON } from "../../helpers/application-listing-publisher.js";

const entry = (overrides: Record<string, unknown> = {}) => ({
  id: "autobyteus/lead-radar", name: "Lead Radar", description: "Finds leads.", publisher: "AutoByteus", version: "1.0.0", icon: TEST_ICON,
  requires: { manifestVersion: "5", frontendSdkContractVersion: "6", backendDefinitionContractVersion: "7" },
  packageUrl: "https://github.com/AutoByteus/autobyteus-lead-radar/releases/download/v1.0.0/lead-radar-1.0.0.tar.gz", sha256: "d".repeat(64),
  ...overrides,
});

describe("readApplicationListingEntry (design-spec C-1)", () => {
  it("reads every field of an entry and ignores fields it does not know, at either level", () => {
    const read = readApplicationListingEntry({ ...entry({ translations: { "zh-CN": { name: "线索雷达", description: "找线索。" }, fr: { name: 1 } } }), futureField: { price: "9 EUR" } });
    expect(read).toEqual({
      id: "autobyteus/lead-radar", name: "Lead Radar", description: "Finds leads.", publisher: "AutoByteus", version: "1.0.0", icon: TEST_ICON,
      translations: { "zh-CN": { name: "线索雷达", description: "找线索。" } },
      requires: { manifestVersion: "5", frontendSdkContractVersion: "6", backendDefinitionContractVersion: "7" },
      packageUrl: expect.stringContaining("lead-radar-1.0.0.tar.gz"), sha256: "d".repeat(64),
    });
    expect(readApplicationListingEntry(entry()).translations).toBeNull();
  });

  it("refuses an entry whose own fields do not read, naming the field", () => {
    const refusals: [Record<string, unknown>, RegExp][] = [
      [{ id: "lead-radar" }, /id is not <publisher>\/<application>/],
      [{ id: "Auto/Radar" }, /id is not/],
      [{ id: undefined }, /its id is missing/],
      [{ name: " " }, /its name is missing/],
      [{ description: 3 }, /its description is missing/],
      [{ publisher: undefined }, /its publisher is missing/],
      [{ version: "1.0" }, /version is not x\.y\.z/],
      [{ icon: "https://x/icon.png" }, /icon is not a small base64 image/],
      [{ icon: `data:image/png;base64,${"A".repeat(APPLICATION_LISTING_ICON_MAX_LENGTH)}` }, /icon is not a small base64 image/],
      [{ requires: undefined }, /requires is missing/],
      [{ requires: { manifestVersion: 5 } }, /requires is missing or not a map of text/],
      [{ packageUrl: "http://x/p.tar.gz" }, /packageUrl is not an https URL/],
      [{ packageUrl: undefined }, /its packageUrl is missing/],
      [{ sha256: "ABC" }, /sha256 is not 64 lowercase hex/],
    ];
    for (const [overrides, message] of refusals) {
      expect(() => readApplicationListingEntry(entry(overrides)), JSON.stringify(overrides)).toThrow(ApplicationListingEntryError);
      expect(() => readApplicationListingEntry(entry(overrides)), JSON.stringify(overrides)).toThrow(message);
    }
    expect(() => readApplicationListingEntry("text")).toThrow(/not an object/);
  });

  it("names the application the package must hold: the listing ID's second part", () => {
    expect(applicationIdOf("autobyteus/lead-radar")).toBe("lead-radar");
  });
});

describe("isRunnableHere (REQ-003, REQ-009)", () => {
  it("runs an entry whose every requirement is a supported one, including one that requires nothing", () => {
    expect(isRunnableHere(readApplicationListingEntry(entry()))).toBe(true);
    expect(isRunnableHere(readApplicationListingEntry(entry({ requires: {} })))).toBe(true);
  });

  it("needs a newer AutoByteus for an unsupported value or for a key it does not know", () => {
    expect(isRunnableHere(readApplicationListingEntry(entry({ requires: { manifestVersion: "6", frontendSdkContractVersion: "6", backendDefinitionContractVersion: "7" } })))).toBe(false);
    expect(isRunnableHere(readApplicationListingEntry(entry({ requires: { manifestVersion: "5", license: "1" } })))).toBe(false);
    expect(isRunnableHere(readApplicationListingEntry(entry({ requires: { constructor: "x" } })))).toBe(false);
  });
});

describe("the listing's source (REQ-002, REQ-013, AC-012)", () => {
  it("is the fixed release of AutoByteus/autobyteus-applications with the built-in key, unless a developer's listing is set", () => {
    expect(APPLICATIONS_LISTING_URL).toBe("https://github.com/AutoByteus/autobyteus-applications/releases/download/listing/applications-listing.json");
    expect(readApplicationListingSource({})).toEqual({ url: APPLICATIONS_LISTING_URL, publicKeyPem: APPLICATIONS_LISTING_PUBLIC_KEY_PEM });
    expect(readApplicationListingSource({ AUTOBYTEUS_APPLICATIONS_LISTING_URL: " https://dev/l.json ", AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY: "PEM" }))
      .toEqual({ url: "https://dev/l.json", publicKeyPem: "PEM" });
    expect(readApplicationListingSource({ AUTOBYTEUS_APPLICATIONS_LISTING_URL: "https://dev/l.json" }).publicKeyPem).toBe(APPLICATIONS_LISTING_PUBLIC_KEY_PEM);
  });
});
