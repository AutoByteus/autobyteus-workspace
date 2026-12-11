import type {
  ApplicationExecutionResourceOverride,
  ApplicationLaunchOverride,
} from "@autobyteus/application-sdk-contracts";
import type {
  StoredApplicationLaunchOverride,
  StoredJsonCell,
} from "../../application-orchestration/stores/application-launch-override-store.js";

export const readParsedStoredJsonCell = (cell: StoredJsonCell): unknown | null =>
  cell.state === "parsed" ? cell.value : null;

/** The saved settings as stored, without validation: shown back to the owner when they cannot be evaluated. */
export const readRawStoredApplicationLaunchOverride = (
  stored: StoredApplicationLaunchOverride | null,
): ApplicationExecutionResourceOverride | null => {
  if (!stored) return null;
  return {
    slotKey: stored.slotKey,
    launchOverride: stored.launchOverride.state === "parsed"
      ? structuredClone(stored.launchOverride.value) as ApplicationLaunchOverride
      : null,
  };
};
