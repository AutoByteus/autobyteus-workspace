#!/usr/bin/env node
// Post-release check of the application listing (autobyteus-46, API/E2E; for delivery, after OA-002 releases `listing`).
//
// Purpose: before the first release a built node with no override shows the listing as UNREACHABLE (HTTP 404). After the
// release it must show it as VERIFIED: the signature of the released applications-listing.json verifies with the public
// key built into the node. This script does exactly what the node does, with the built node's own code: it builds the
// signed list from `readApplicationListingSource({})` (no override: the built-in URL and key) and
// `readApplicationListingEntry` of `dist/`, fetches it once with the real network, and prints the result.
//
// Usage (after `pnpm -C autobyteus-server-ts build`, from the repository root; public GET only, no credential, no key):
//   env -u AUTOBYTEUS_APPLICATIONS_LISTING_URL -u AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY \
//     node tickets/in-progress/applications-catalog/probes/api-post-release-check.mjs [--expect-entries <n>]
// `--use-environment` keeps the override variables (a self-test against a local publisher; never for the real check).
// Exit 0 and "status: verified" = the check passes. Exit 1 = the node would show the list as unverified or unreachable.
// It prints the entry ids of the verified copy (an application listing starts empty: 0 entries is a pass).
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "../../../..");
const dist = (file) => pathToFileURL(path.join(root, "autobyteus-server-ts", "dist", file)).href;
const { SignedList } = await import(dist("distribution/signed-list.js"));
const { readApplicationListingSource } = await import(dist("application-packages/listing/application-listing-source.js"));
const { readApplicationListingEntry } = await import(dist("application-packages/listing/application-listing-entry.js"));

const argument = process.argv.indexOf("--expect-entries");
const expected = argument > 0 ? Number(process.argv[argument + 1]) : null;

// The real check ignores any developer override in the environment; `--use-environment` keeps it (a self-test of this script).
const environment = { ...process.env };
if (!process.argv.includes("--use-environment")) {
  delete environment.AUTOBYTEUS_APPLICATIONS_LISTING_URL;
  delete environment.AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY;
}
const source = readApplicationListingSource(environment);
const list = new SignedList({
  url: source.url, publicKeyPem: source.publicKeyPem, listField: "applications", readEntry: readApplicationListingEntry, logName: "APPLICATIONS_LISTING",
}, fetch);
const view = await list.fetch();
console.log(`url: ${source.url}`);
console.log(`status: ${view.status} entries: ${view.entries.length}`);
for (const entry of view.entries) console.log(`  ${entry.id} ${entry.version}`);
const ok = view.status === "verified" && (expected === null || view.entries.length === expected);
console.log(ok ? "PASS: a built node verifies the released listing" : "FAIL: a built node would not show a verified listing");
process.exit(ok ? 0 : 1);
