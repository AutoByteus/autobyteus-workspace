// Probe (autobyteus-687): what the Claude Agent SDK says about how it is billed, before any model call.
// Prints only apiKeySource, subscriptionType, tokenSource and apiProvider (no email or organization).
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const SDK = process.argv[2];
const { query } = await import(SDK);
const cwd = mkdtempSync(path.join(tmpdir(), "claude-billing-probe-"));
const q = query({ prompt: "Reply with exactly OK", options: { cwd, model: "claude-haiku-4-5", maxTurns: 1, settingSources: [] } });
for await (const message of q) {
  if (message.type === "system" && message.subtype === "init") {
    const info = await q.accountInfo().catch((e) => ({ error: String(e) }));
    console.log(JSON.stringify({ apiKeySource: message.apiKeySource, subscriptionType: info.subscriptionType ?? null, tokenSource: info.tokenSource ?? null, apiProvider: info.apiProvider ?? null, accountError: info.error ?? null }));
    await q.interrupt().catch(() => {});
    break;
  }
}
process.exit(0);
