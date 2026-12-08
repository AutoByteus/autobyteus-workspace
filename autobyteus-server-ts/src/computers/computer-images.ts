import { readFileSync } from "node:fs";
import { COMPUTER_NODE_IMAGE_SETTING, RELEASE_VERSION_SETTING } from "./computer-settings.js";

/**
 * The release's pin of its desktop base image (`docker/system-level.json`, shipped in the server package): the one
 * source of the image a plain computer runs, the same base the node image is built on. It resolves from `src/computers`
 * and `dist/computers` alike.
 */
const SYSTEM_LEVEL_FILE = new URL("../../docker/system-level.json", import.meta.url);
const PLAIN_COMPUTER_REPOSITORY = "autobyteus/chrome-vnc";

/**
 * A plain computer's image, `autobyteus/chrome-vnc@<baseImages.default>`; `null` when the pin cannot be read (the
 * manager refuses `COMPUTER_IMAGE_UNKNOWN`).
 */
export const plainComputerImage = (file: URL | string = SYSTEM_LEVEL_FILE): string | null => {
  try {
    const pin = JSON.parse(readFileSync(file, "utf8")) as { baseImages?: { default?: unknown } };
    const digest = pin.baseImages?.default;
    return typeof digest === "string" && /^sha256:[0-9a-f]{64}$/.test(digest) ? `${PLAIN_COMPUTER_REPOSITORY}@${digest}` : null;
  } catch {
    return null;
  }
};

/**
 * The image a computer with AutoByteus starts from: the setting when set, else the published server image of this
 * node's own release; `null` when neither is known (a development build refuses `COMPUTER_IMAGE_UNKNOWN`).
 */
export const computerNodeImage = (read: (key: string) => string | undefined): string | null => {
  const configured = read(COMPUTER_NODE_IMAGE_SETTING)?.trim();
  if (configured) return configured;
  const version = read(RELEASE_VERSION_SETTING)?.trim();
  return version ? `autobyteus/autobyteus-server:${version}` : null;
};
