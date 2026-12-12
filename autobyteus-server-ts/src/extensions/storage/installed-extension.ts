import fs from "node:fs/promises";
import path from "node:path";
import { readExtensionDescription, type ExtensionDescription } from "../domain/extension-description.js";
import { errorMessage } from "../domain/extension-error.js";

/** What an extension's `package/` folder holds: nothing, a description of this extension, or files that cannot be read. */
export type InstalledExtension =
  | Readonly<{ kind: "none" }>
  | Readonly<{ kind: "readable"; description: ExtensionDescription }>
  | Readonly<{ kind: "unreadable"; reason: string }>;

/** Installed ⇔ a valid `<packageDir>/extension.json` that describes the extension `id`. */
export const readInstalledExtension = async (packageDir: string, id: string): Promise<InstalledExtension> => {
  let raw: string;
  try {
    raw = await fs.readFile(path.join(packageDir, "extension.json"), "utf8");
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "ENOENT" ? { kind: "none" } : { kind: "unreadable", reason: errorMessage(error) };
  }
  try {
    const description = readExtensionDescription(JSON.parse(raw));
    if (description.id !== id) return { kind: "unreadable", reason: `package/extension.json describes ${description.id}` };
    return { kind: "readable", description };
  } catch (error) {
    return { kind: "unreadable", reason: `package/extension.json: ${errorMessage(error)}` };
  }
};
