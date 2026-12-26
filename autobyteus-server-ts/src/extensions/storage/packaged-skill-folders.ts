import fs from "node:fs/promises";
import path from "node:path";
import type { PackagedSkillFolder } from "../domain/extension-agent-kit.js";
import { bringsAgentKit, type ExtensionDescription } from "../domain/extension-description.js";
import { errorMessage } from "../domain/extension-error.js";

const isMissing = (error: unknown): boolean => (error as NodeJS.ErrnoException).code === "ENOENT";

/**
 * The skill folders of an installed package (`skills/<name>/SKILL.md`, contract 8), by name. No file of them is opened.
 * A folder without a `SKILL.md`, or one that cannot be read, is left out and told to `leftOut`; a package without a
 * `skills/` folder has none.
 */
export const readPackagedSkillFolders = async (
  packageDir: string, leftOut: (name: string, reason: string) => void = () => undefined,
): Promise<readonly PackagedSkillFolder[]> => {
  const root = path.join(packageDir, "skills");
  let names: string[];
  try {
    names = (await fs.readdir(root, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  } catch (error) {
    if (isMissing(error)) return [];
    throw error;
  }
  const folders: PackagedSkillFolder[] = [];
  for (const name of names.sort((left, right) => left.localeCompare(right))) {
    const folder = path.join(root, name);
    try {
      if (!(await fs.stat(path.join(folder, "SKILL.md"))).isFile()) throw new Error("SKILL.md is not a file");
      folders.push({ name, path: folder });
    } catch (error) {
      leftOut(name, isMissing(error) ? "it has no SKILL.md" : errorMessage(error));
    }
  }
  return folders;
};

/**
 * The skill folders an installed package gives agents: none below contract 8, or of a version this AutoByteus does not
 * support.
 */
export const readAgentSkillFolders = async (
  description: Pick<ExtensionDescription, "contractVersion">, packageDir: string,
  leftOut?: (name: string, reason: string) => void,
): Promise<readonly PackagedSkillFolder[]> =>
  bringsAgentKit(description) ? readPackagedSkillFolders(packageDir, leftOut) : [];
