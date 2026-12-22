import { RuntimeAccounts, setRuntimeAccounts } from "../../src/runtime-management/runtime-accounts/runtime-accounts.js";
import { AppConfigProvider } from "../../src/config/app-config-provider.js";
import { ensureTestDataDir, getTestDatabaseUrl } from "./prisma-test-config.js";
import { configureTokenUsageCapability } from "../../src/token-usage/providers/token-usage-capability.js";
import { configureCustomLlmProviderAvailability } from "../../src/llm-management/llm-providers/stores/custom-llm-provider-availability.js";
import { configureApplicationStorageCapability } from "../../src/application-storage/application-storage-capability.js";

// The shared test data folder's database, which the global setup migrated: `repository_prisma`'s own input in
// tests (autobyteus-623). The server never reads DATABASE_URL; its config derives the same file from the folder.
process.env.DATABASE_URL = getTestDatabaseUrl();
process.env.DATABASE_URL_TEST = process.env.DATABASE_URL;

// A config the provider makes without a data folder lands on the shared test data folder instead of the app root, so
// no test opens or creates `<server>/db/*.db`; a test that names its own folder gets exactly that, as before. This is
// test code: production has no such option (autobyteus-623, DESIGN.md rule 11).
const testDataDir = ensureTestDataDir();
setRuntimeAccounts(new RuntimeAccounts(testDataDir, testDataDir));
const providerState = AppConfigProvider as unknown as { instance: ReturnType<typeof AppConfigProvider.getConfig> | null };
const initializeProvider = AppConfigProvider.initialize.bind(AppConfigProvider);
AppConfigProvider.initialize = (options = {}) => {
  const named = typeof options.appDataDir === "string" && options.appDataDir.trim().length > 0;
  return initializeProvider(named || providerState.instance ? options : { ...options, appDataDir: testDataDir });
};
AppConfigProvider.getConfig = () => providerState.instance ?? AppConfigProvider.initialize();

// Tests start as an install whose migrations have all succeeded; a test that needs a pending capability sets it.
configureTokenUsageCapability({ kind: "READY" });
configureCustomLlmProviderAvailability(true);
// Application folders are migrated (autobyteus-732, `20261204_application_short_folders`): in-process servers and stores
// read and allocate folder records. A test of the held-back state sets it pending itself.
configureApplicationStorageCapability(true);
