import { capturedTestVaultSetting } from "../../../../test-support/test-vault/test-vault-selection.js";
import { installTestVaultAccess } from "../../../../test-support/test-vault/install-test-vault-access.mjs";

/** Capture sourceHome before changing HOME in process. Child servers reuse the file until suite teardown. */
export function prepareLiveHome(home: string | undefined, sourceHome?: string) {
  return installTestVaultAccess(home, capturedTestVaultSetting(), sourceHome);
}
