import fs from "node:fs";
import path from "node:path";
import { ANTIGRAVITY_CREDENTIAL_ENV } from "../../runtime-credentials/runtime-credential-env.js";
import type { RuntimeAccountFolder } from "./runtime-account-folder-types.js";
import { historyEntry, linkSettings, shellValue, UnsharedEntry } from "./link-shared-entries.js";

export const antigravity: RuntimeAccountFolder = {
  name: "Antigravity", credentials: ANTIGRAVITY_CREDENTIAL_ENV, supported: platform => platform === "darwin",
  prepare(folder, home, checkOnly) {
    const source = path.join(home, ".gemini", "antigravity-cli");
    const own = path.join(folder, ".gemini", "antigravity-cli");
    for (const dir of [path.dirname(own), own]) {
      if (!checkOnly) fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      const entry = fs.lstatSync(dir, { throwIfNoEntry: false });
      if (entry && !entry.isDirectory()) throw new UnsharedEntry(path.basename(dir));
    }
    for (const name of ["conversations", "brain", "implicit"]) historyEntry(source, own, name, checkOnly);
    historyEntry(source, own, "conversation_summaries.db", checkOnly, true);
    if (checkOnly) return;
    linkSettings(path.dirname(source), path.dirname(own), ["config"]);
    linkSettings(source, own, ["settings.json"]);
    for (const rc of [".zshenv", ".bashrc", ".bash_profile", ".profile"]) {
      const file = path.join(folder, rc);
      if (!fs.lstatSync(file, { throwIfNoEntry: false })) {
        try {
          fs.writeFileSync(file, `export HOME=${shellValue(home)}\n[ -f "$HOME/${rc}" ] && . "$HOME/${rc}"\n`,
            { flag: "wx", mode: 0o600 });
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== "EEXIST" || !fs.lstatSync(file).isFile()) throw error;
        }
      }
    }
  },
  environment: folder => ({ HOME: folder, BASH_ENV: path.join(folder, ".bashrc") }),
  command: folder => (folder ? "HOME=" + shellValue(folder) + " " : "") + "agy login",
};
