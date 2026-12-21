import path from "node:path";
import { CLAUDE_CREDENTIAL_ENV } from "../../runtime-credentials/runtime-credential-env.js";
import type { RuntimeAccountFolder } from "./runtime-account-folder-types.js";
import { historyEntry, linkSettings, shellValue } from "./link-shared-entries.js";

export const claude: RuntimeAccountFolder = {
  name: "Claude Agent SDK", credentials: CLAUDE_CREDENTIAL_ENV, supported: () => true,
  prepare(folder, home, checkOnly) {
    const source = process.env.CLAUDE_CONFIG_DIR?.trim() || path.join(home, ".claude");
    historyEntry(source, folder, "projects", checkOnly);
    if (!checkOnly) linkSettings(source, folder, [
      "settings.json", "CLAUDE.md", "skills", "commands", "agents", "plugins", "output-styles",
    ]);
  },
  environment: folder => ({ CLAUDE_CONFIG_DIR: folder }),
  command: folder => (folder ? "CLAUDE_CONFIG_DIR=" + shellValue(folder) + " " : "") + "claude auth login",
};
