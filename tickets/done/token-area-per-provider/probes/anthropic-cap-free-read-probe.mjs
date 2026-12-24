// Probe (autobyteus-687): does Anthropic's free count_tokens call show a reached spend limit?
// Uses the test vault's key only (AUTOBYTEUS_TEST_VAULT). count_tokens runs no model and is not billed.
// Prints the status, the error type and the message only; never the key, headers or request id.
import { pathToFileURL } from "node:url";
const root = process.argv[2];
const { resolveProviderApiKeyResolver } = await import(pathToFileURL(`${root}/autobyteus-ts/dist/secrets/provider-api-key-resolver.js`));
const secret = await resolveProviderApiKeyResolver().resolve("ANTHROPIC");
const use = (key) => fetch("https://api.anthropic.com/v1/messages/count_tokens", {
  method: "POST",
  headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
  body: JSON.stringify({ model: "claude-haiku-5-5", messages: [{ role: "user", content: "hi" }] }),
});
const key = secret.revealToTrustedConsumer(); // handed straight to the provider call, never printed
const response = await use(key);
const body = await response.json().catch(() => null);
console.log(JSON.stringify({ status: response.status, type: body?.error?.type ?? null, message: body?.error?.message ?? null, input_tokens: body?.input_tokens ?? null }));
