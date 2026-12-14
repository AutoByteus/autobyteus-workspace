import { writeAtomicTextSync } from "./atomic-text-sync.js";

/** Small metadata publication (mode 0600); callers must not await between validation and this rename. */
export function writeAtomicJsonSync(destination: string, value: unknown): void {
  writeAtomicTextSync(destination, JSON.stringify(value, null, 2) + "\n", 0o600);
}
