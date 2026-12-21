import { RuntimeKind } from "../../runtime-kind-enum.js";
import {
  DEEPSEEK_HARNESS_INSTALL_URL,
  DEEPSEEK_HARNESS_NPM_PACKAGE,
  deepSeekHarnessCommand,
} from "../../deepseek-harness/deepseek-harness-identity.js";
import { DEEPSEEK_HARNESS_RELAY_UNAVAILABLE_MESSAGE } from "../../deepseek-harness/deepseek-harness-capability.js";
import type { AgentRuntimeStrategy } from "../agent-runtime-strategy.js";
import type { SignInReading } from "../agent-runtime-sign-in-reader.js";
import { runRuntimeCommand } from "../runtime-command-runner.js";
import { extractRuntimeVersion, readRuntimeVersion } from "../runtime-version.js";

/** `npm view` asks the npm registry, so it gets longer than a local `--version`. */
const NETWORK_COMMAND_TIMEOUT_MS = 15_000;

/**
 * DeepSeek Harness: installed and updated with npm. It always calls DeepSeek through the credential proxy with a key
 * of the Key Vault, so the provider relays say whether it is signed in; dsh reports no usage limits.
 */
export const createDeepSeekHarnessAgentRuntimeStrategy = (): AgentRuntimeStrategy => {
  return {
    runtimeKind: RuntimeKind.DEEPSEEK_HARNESS,
    signInRoute: "apiKeySetting",
    installInstructionsUrl: DEEPSEEK_HARNESS_INSTALL_URL,
    resolveExecutable: deepSeekHarnessCommand,
    readVersion: readRuntimeVersion,
    /** The npm registry's current version of the package. */
    async readLatestVersion() {
      const result = await runRuntimeCommand("npm", ["view", DEEPSEEK_HARNESS_NPM_PACKAGE, "version"], NETWORK_COMMAND_TIMEOUT_MS);
      const version = result.exitCode === 0 ? extractRuntimeVersion(result.stdout) : null;
      if (!version) throw new Error(`npm view ${DEEPSEEK_HARNESS_NPM_PACKAGE} gave no version.`);
      return { version, channel: null, newerChannel: null };
    },
    /** Asked only where this process runs no credential proxy, without which dsh cannot run. */
    readSignIn: async (): Promise<SignInReading> => ({ state: "signedOut", detail: DEEPSEEK_HARNESS_RELAY_UNAVAILABLE_MESSAGE }),
    readUsageLimits: async () => Object.freeze({ state: "not_reported" as const }),
    updateArgv: () => ["npm", "install", "-g", `${DEEPSEEK_HARNESS_NPM_PACKAGE}@latest`],
  };
};
