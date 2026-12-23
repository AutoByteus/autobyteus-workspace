import path from "node:path";
import { afterAll, expect } from "vitest";
import { isLiveRun, outsideRequests } from "../helpers/outside-request-guard.js";

/**
 * E2E tests reach no host outside this computer (autobyteus-151), unless the run sets a live gate. Runs before the test
 * file, so the `fetch` its stub keeps for the requests it does not answer is the guarded one.
 */
const E2E_ROOT = path.resolve(import.meta.dirname, "../e2e") + path.sep;

if (expect.getState().testPath?.startsWith(E2E_ROOT) && !isLiveRun(process.env)) {
  globalThis.fetch = outsideRequests.guard(globalThis.fetch);
  afterAll(outsideRequests.assertNothingRefused);
}
