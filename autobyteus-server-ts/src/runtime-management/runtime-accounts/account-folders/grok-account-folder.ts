import path from "node:path";
import { GROK_CREDENTIAL_ENV } from "../../runtime-credentials/runtime-credential-env.js";
import type { RuntimeAccountFolder } from "./runtime-account-folder-types.js";

export const grok: RuntimeAccountFolder = {
  name: "Grok Build", credentials: GROK_CREDENTIAL_ENV, supported: () => true,
  prepare() {}, // Grok keeps the same home.
  environment: folder => ({ GROK_AUTH_PATH: path.join(folder, "auth.json") }),
};
