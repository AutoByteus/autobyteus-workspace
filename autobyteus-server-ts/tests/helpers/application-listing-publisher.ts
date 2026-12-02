import { generateKeyPairSync, sign, type KeyObject } from "node:crypto";
import type { ApplicationListingEntry } from "../../src/application-packages/listing/application-listing-entry.js";
import type { ApplicationListingSource } from "../../src/application-packages/listing/application-listing-source.js";
import { sha256Of } from "./application-package-archive.js";

export const LISTING_URL = "https://listing.test/applications-listing.json";

/** A one-pixel PNG as the listing's `icon`. */
export const TEST_ICON = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

/**
 * An in-memory web with a publisher of the application listing: packages at `https://acme.test/<name>`, a listing
 * signed with the publisher's key at `LISTING_URL`. `unreachable` makes every fetch throw; `signWith` another key
 * makes the listing unverifiable.
 */
export class TestListingWeb {
  readonly files = new Map<string, Buffer>();
  unreachable = false;
  readonly requested: string[] = [];
  readonly keys = generateKeyPairSync("ed25519");
  readonly source: ApplicationListingSource = {
    url: LISTING_URL,
    publicKeyPem: this.keys.publicKey.export({ type: "spki", format: "pem" }).toString(),
  };

  readonly fetch: typeof fetch = async (input) => {
    const url = String(input instanceof Request ? input.url : input);
    this.requested.push(url);
    if (this.unreachable) throw new TypeError("fetch failed");
    const body = this.files.get(url);
    return body ? new Response(new Uint8Array(body)) : new Response("not found", { status: 404 });
  };

  /** Makes a package file downloadable and returns the entry that lists it. */
  publishPackage(
    bytes: Buffer,
    entry: Partial<ApplicationListingEntry> & Pick<ApplicationListingEntry, "id" | "version">,
  ): ApplicationListingEntry {
    const packageUrl = `https://acme.test/${entry.id.replace("/", "-")}-${entry.version}.tar.gz`;
    this.files.set(packageUrl, bytes);
    return {
      name: entry.id, description: `About ${entry.id}`, publisher: "Acme", icon: TEST_ICON, translations: null, requires: {},
      packageUrl, sha256: sha256Of(bytes), ...entry,
    };
  }

  /** Signs and publishes the listing. Entries are written as given, so a test may publish one that does not read. */
  publishListing(entries: unknown[], signWith: KeyObject = this.keys.privateKey): void {
    const bytes = Buffer.from(JSON.stringify({ applications: entries }));
    this.files.set(LISTING_URL, bytes);
    this.files.set(`${LISTING_URL}.sig`, Buffer.from(sign(null, bytes, signWith).toString("base64")));
  }
}
