import { claude } from "./claude-account-folder.js";
import { codex } from "./codex-account-folder.js";
import { grok } from "./grok-account-folder.js";
import { antigravity } from "./antigravity-account-folder.js";

export interface RuntimeAccountFolder {
  name: string;
  credentials: readonly string[];
  supported(platform: NodeJS.Platform): boolean;
  prepare(folder: string, home: string, checkOnly: boolean): void;
  environment(folder: string): NodeJS.ProcessEnv;
  command?(folder: string | null): string;
}

export const accountFolders: Readonly<Record<string, RuntimeAccountFolder>> = {
  claude_agent_sdk: claude, codex_app_server: codex, grok_build: grok, antigravity_cli: antigravity,
};
