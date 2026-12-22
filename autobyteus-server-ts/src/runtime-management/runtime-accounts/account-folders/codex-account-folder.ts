import path from "node:path";
import { CODEX_CREDENTIAL_ENV } from "../../runtime-credentials/runtime-credential-env.js";
import type { RuntimeAccountFolder } from "./runtime-account-folder-types.js";
import { linkSettings } from "./link-shared-entries.js";

export const codex: RuntimeAccountFolder = {
  name: "Codex", credentials: CODEX_CREDENTIAL_ENV, supported: () => true,
  prepare(folder, home) {
    const source = process.env.CODEX_HOME?.trim() || path.join(home, ".codex");
    linkSettings(source, folder, [
      "config.toml", "AGENTS.md", "skills", "rules", "prompts", "plugins", "hooks.json",
    ]);
  },
  environment: folder => ({ CODEX_HOME: folder }),
};
