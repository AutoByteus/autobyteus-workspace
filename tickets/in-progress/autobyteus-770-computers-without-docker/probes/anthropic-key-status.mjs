// autobyteus-770 FU-770-02: ONE direct Anthropic call with the test vault's key (smallest prompt, max_tokens 1).
// Prints only the HTTP status and, on an error, the error type and message (never the key or a header).
// Usage: AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault node anthropic-key-status.mjs <autobyteus-ts dist folder> <model>
import path from "node:path";
import { pathToFileURL } from "node:url";

const [dist, model] = process.argv.slice(2);
const load = (rel) => import(pathToFileURL(path.join(dist, rel)).href);
const { openVerifiedTestVault } = await load("secrets/vault/open-test-vault.js");
const { readSecretEntry } = await load("secrets/vault/read-secret-entry.js");
const { secretId } = await load("secrets/vault/secret-id.js");

const vault = await openVerifiedTestVault(process.env.AUTOBYTEUS_TEST_VAULT);
let key;
try {
  key = await readSecretEntry(vault.store, vault.rootKey, vault.metadata, secretId("provider.anthropic.api-key"));
} finally {
  vault.close();
}
const response = await fetch("https://api.anthropic.com/v1/messages", {
  method: "POST",
  headers: { "x-api-key": key.revealToTrustedConsumer(), "anthropic-version": "2023-06-01", "content-type": "application/json" },
  body: JSON.stringify({ model, max_tokens: 1, messages: [{ role: "user", content: "Hi" }] }),
});
const body = await response.json().catch(() => ({}));
console.log(JSON.stringify({ status: response.status, errorType: body?.error?.type ?? null, errorMessage: body?.error?.message ?? null }));
