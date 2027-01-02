import { randomUUID } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { resolveGeminiKey } from "autobyteus-ts/utils/gemini-helper.js";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { GeminiConfigurationService } from "../../../../src/llm-management/services/gemini-configuration-service.js";
import { createRunProviderApiKeyResolver } from "../../../../src/secret-management/resolution/runtime-provider-api-key-resolvers.js";
import { getSecretVaultRuntime } from "../../../../src/secret-management/secret-vault-runtime.js";
import { addKey, vaultRequest } from "../../helpers/key-vault.js";
import { startStudioE2eRuntimeServer } from "../../helpers/studio-runtime-test-server.js";
import { openFixtureKeyrings } from "../../helpers/test-keyrings.js";

// AC-116: in-process server with real vault and Gemini's pre-transport selection. Never call Google.
it("names the keyless AI Studio organization instead of falling back to Express", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "gemini-organization-"));
  const run = randomUUID();
  try {
    await writeFile(path.join(root, ".env"), "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\n");
    appConfigProvider.config.setCustomAppDataDir(root);
    const close = await openFixtureKeyrings();
    try {
      const { fastify, mainUrl: { origin } } = await startStudioE2eRuntimeServer();
      try {
        const ring = "provider.google.ai-studio.api-key";
        const ai = await addKey(origin, ring, randomUUID(), "Company");
        await addKey(origin, "provider.google.vertex-express.api-key", randomUUID());
        const route = "/keyrings/" + ring + "/organizations/" + ai.inUse;
        await vaultRequest(origin, route + "/key", "DELETE");
        const selection = await new GeminiConfigurationService().resolveActiveRuntime();
        expect(selection.kind).toBe("aiStudio");
        const resolver = createRunProviderApiKeyResolver(run);
        await expect(resolveGeminiKey(selection, resolver)).rejects.toThrow(/Gemini.*Company/);
        expect(getSecretVaultRuntime().runKeys.problemOf(run)).toMatchObject({
          problem: "KEY_REMOVED", keyring: ring, label: "Company",
        });
        const replacement = randomUUID();
        await vaultRequest(origin, route, "PATCH", { value: replacement });
        expect((await resolveGeminiKey(selection, resolver))?.revealToTrustedConsumer() === replacement).toBe(true);
      } finally {
        getSecretVaultRuntime().runKeys.release(run);
        await fastify.close();
      }
    } finally { await close(); }
  } finally { await rm(root, { force: true, recursive: true }); }
}, 90_000);
