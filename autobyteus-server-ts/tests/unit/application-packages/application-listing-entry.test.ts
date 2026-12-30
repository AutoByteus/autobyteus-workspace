import { createHash, createPublicKey } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { APPLICATION_LISTING_ICON_MAX_LENGTH, ApplicationListingEntryError, applicationIdOf, readApplicationListingEntry, runnabilityHere } from "../../../src/application-packages/listing/application-listing-entry.js";
import { readApplicationListingSource, APPLICATIONS_LISTING_URL, APPLICATIONS_LISTING_PUBLIC_KEY_PEM } from "../../../src/application-packages/listing/application-listing-source.js";
import { EXTENSIONS_CATALOG_PUBLIC_KEY_PEM } from "../../../src/extensions/catalog/extension-catalog-source.js";
import { TEST_ICON } from "../../helpers/application-listing-publisher.js";

const entry = (overrides: Record<string, unknown> = {}) => ({
  id: "autobyteus/lead-radar", name: "Lead Radar", description: "Finds leads.", publisher: "AutoByteus", version: "1.0.0", icon: TEST_ICON,
  requires: { manifestVersion: "5", frontendSdkContractVersion: "7", backendDefinitionContractVersion: "7" },
  packageUrl: "https://github.com/AutoByteus/autobyteus-lead-radar/releases/download/v1.0.0/lead-radar-1.0.0.tar.gz", sha256: "d".repeat(64),
  ...overrides,
});

describe("readApplicationListingEntry (design-spec C-1)", () => {
  it("reads every field of an entry and ignores fields it does not know, at either level", () => {
    const read = readApplicationListingEntry({ ...entry({ translations: { "zh-CN": { name: "线索雷达", description: "找线索。" }, fr: { name: 1 } } }), futureField: { price: "9 EUR" } });
    expect(read).toEqual({
      id: "autobyteus/lead-radar", name: "Lead Radar", description: "Finds leads.", publisher: "AutoByteus", version: "1.0.0", icon: TEST_ICON,
      minimumAutoByteus: null, translations: { "zh-CN": { name: "线索雷达", description: "找线索。" } },
      requires: { manifestVersion: "5", frontendSdkContractVersion: "7", backendDefinitionContractVersion: "7" },
      packageUrl: expect.stringContaining("lead-radar-1.0.0.tar.gz"), sha256: "d".repeat(64),
    });
    expect(readApplicationListingEntry(entry()).translations).toBeNull();
  });

  it("keeps a well-formed minimum as a hint only; old or malformed hints do not exclude an entry", () => {
    for (const minimumAutoByteus of ["9.9.9", "1.5.16-beta.9"]) {
      const read = readApplicationListingEntry(entry({ minimumAutoByteus }));
      expect(read.minimumAutoByteus).toBe(minimumAutoByteus);
      expect(runnabilityHere(read)).toBe("RUNNABLE");
    }
    for (const minimumAutoByteus of [undefined, null, 1, {}, "9.9", " 9.9.9", "9.9.9-", "9.9.9+1"]) {
      expect(readApplicationListingEntry(entry({ minimumAutoByteus })).minimumAutoByteus).toBeNull();
    }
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

describe("runnabilityHere (AC-020)", () => {
  it.each([
    [{ frontendSdkContractVersion: "7" }, "RUNNABLE"],
    [{ manifestVersion: "4" }, "MADE_FOR_OLDER_AUTOBYTEUS"],
    [{ frontendSdkContractVersion: "6" }, "MADE_FOR_OLDER_AUTOBYTEUS"],
    [{ frontendSdkContractVersion: "10" }, "NEEDS_NEWER_AUTOBYTEUS"],
    [{ unknown: "1" }, "NEEDS_NEWER_AUTOBYTEUS"],
    [{ manifestVersion: "4", frontendSdkContractVersion: "8" }, "NEEDS_NEWER_AUTOBYTEUS"],
    [{ manifestVersion: "6", frontendSdkContractVersion: "6" }, "NEEDS_NEWER_AUTOBYTEUS"],
    [{ manifestVersion: "4", unknown: "1" }, "NEEDS_NEWER_AUTOBYTEUS"],
    [{ manifestVersion: "4", backendDefinitionContractVersion: "x" }, "NEEDS_NEWER_AUTOBYTEUS"],
    [{ manifestVersion: "05" }, "NEEDS_NEWER_AUTOBYTEUS"],
  ] as const)("classifies %o", (requires, expected) => {
    expect(runnabilityHere(readApplicationListingEntry(entry({ requires })))).toBe(expected);
  });

  it("runs an entry whose every requirement is a supported one (REQ-003, REQ-009), including one that requires nothing", () => {
    expect(runnabilityHere(readApplicationListingEntry(entry()))).toBe("RUNNABLE");
    expect(runnabilityHere(readApplicationListingEntry(entry({ requires: {} })))).toBe("RUNNABLE");
  });

  it("needs a newer AutoByteus for an unsupported value or for a key it does not know", () => {
    expect(runnabilityHere(readApplicationListingEntry(entry({ requires: { manifestVersion: "6", frontendSdkContractVersion: "7", backendDefinitionContractVersion: "7" } })))).toBe("NEEDS_NEWER_AUTOBYTEUS");
    expect(runnabilityHere(readApplicationListingEntry(entry({ requires: { manifestVersion: "5", license: "1" } })))).toBe("NEEDS_NEWER_AUTOBYTEUS");
    expect(runnabilityHere(readApplicationListingEntry(entry({ requires: { constructor: "x" } })))).toBe("NEEDS_NEWER_AUTOBYTEUS");
  });
});

describe("the listing's source (REQ-002, REQ-013, AC-012)", () => {
  const setDeveloperListing = (url: string | undefined, publicKey: string | undefined) => {
    vi.stubEnv("AUTOBYTEUS_APPLICATIONS_LISTING_URL", url);
    vi.stubEnv("AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY", publicKey);
  };
  afterEach(() => { vi.unstubAllEnvs(); });

  it("is the fixed release of AutoByteus/autobyteus-applications with the built-in key, unless a developer's listing is set", () => {
    expect(APPLICATIONS_LISTING_URL).toBe("https://github.com/AutoByteus/autobyteus-applications/releases/download/listing/applications-listing.json");
    setDeveloperListing(undefined, undefined);
    expect(readApplicationListingSource()).toEqual({ url: APPLICATIONS_LISTING_URL, publicKeyPem: APPLICATIONS_LISTING_PUBLIC_KEY_PEM });
    setDeveloperListing(" https://dev/l.json ", "PEM");
    expect(readApplicationListingSource()).toEqual({ url: "https://dev/l.json", publicKeyPem: "PEM" });
    setDeveloperListing("https://dev/l.json", undefined);
    expect(readApplicationListingSource().publicKeyPem).toBe(APPLICATIONS_LISTING_PUBLIC_KEY_PEM);
  });

  it("has the listing's public key built in: Ed25519, the key of AutoByteus/autobyteus-applications, not the Extensions' one", () => {
    const fingerprint = (pem: string) => createHash("sha256").update(createPublicKey(pem).export({ type: "spki", format: "der" })).digest("hex");
    expect(createPublicKey(APPLICATIONS_LISTING_PUBLIC_KEY_PEM).asymmetricKeyType).toBe("ed25519");
    // The fingerprint the setup script printed when it created the key (OA-001): a changed constant is a changed key.
    expect(fingerprint(APPLICATIONS_LISTING_PUBLIC_KEY_PEM)).toBe("691c15d153e0f7fc4bd6e20c357742fc5f7ec1b0a20f93cabba2111b6d30bd36");
    expect(fingerprint(APPLICATIONS_LISTING_PUBLIC_KEY_PEM)).not.toBe(fingerprint(EXTENSIONS_CATALOG_PUBLIC_KEY_PEM));
  });
});
