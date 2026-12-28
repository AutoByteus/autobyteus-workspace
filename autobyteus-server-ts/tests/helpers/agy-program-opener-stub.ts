import type { AgyProgramOpener } from "../../src/agent-execution/backends/antigravity/backend/agy-agent-run-backend.js";

/** For a backend whose program the test never stops and opens again. */
export const noAgyReopen: AgyProgramOpener = async () => { throw new Error("this test opens no further program"); };
