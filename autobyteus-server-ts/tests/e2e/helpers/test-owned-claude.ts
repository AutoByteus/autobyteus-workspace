import path from "node:path";
import { afterAll } from "vitest";
import { capturedTestVaultSetting } from "../../../../test-support/test-vault/test-vault-selection.js";
import { startVaultClaude } from "../../../../test-support/test-vault/vault-claude.mjs";

const providers: Awaited<ReturnType<typeof startVaultClaude>>[] = [];
afterAll(async () => { await Promise.all(providers.splice(0).map(provider => provider.stop())); });

/** Only inside a gated suite, with disposable directories owned and removed by the caller. */
export async function testClaudeEnv(home: string, configDir = path.join(home, "claude-config")) {
  const provider = await startVaultClaude(capturedTestVaultSetting(), home, configDir);
  providers.push(provider);
  return provider.env;
}
