import { claude } from "./claude-account-folder.js";
import { codex } from "./codex-account-folder.js";
import { grok } from "./grok-account-folder.js";
import { antigravity } from "./antigravity-account-folder.js";

import type { RuntimeAccountFolder } from "./runtime-account-folder-types.js";

export const accountFolders: Readonly<Record<string, RuntimeAccountFolder>> = {
  claude_agent_sdk: claude, codex_app_server: codex, grok_build: grok, antigravity_cli: antigravity,
};
