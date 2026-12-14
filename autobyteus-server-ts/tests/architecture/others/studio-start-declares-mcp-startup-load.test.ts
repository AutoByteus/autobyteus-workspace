import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * autobyteus-741 (AR-002): configured MCP tools are not settled while the startup load is pending. The Studio
 * start path, which schedules that load in the background, declares it before anything brings runs back; a
 * restored run whose removal looked confirmed before the load ends would hear a false "No longer available".
 * A host that runs no startup load (the in-process E2E host) declares nothing, so it stays settled.
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const read = (path: string): string => readFileSync(resolve(HERE, "../../..", path), "utf8");
const DECLARATION = ".declareStartupLoad()";

describe("the Studio start path declares the startup load of configured MCP tools", () => {
  it("declares it once, right after the Studio is built and before restart resume and the background load", () => {
    const source = read("src/server-runtime.ts");
    const at = (text: string) => {
      const index = source.indexOf(text);
      expect(index, `server-runtime.ts lacks ${text}`).toBeGreaterThanOrEqual(0);
      return index;
    };
    expect(source.split(DECLARATION)).toHaveLength(2);
    const built = at("await buildStudioServer(");
    const declared = at(DECLARATION);
    expect(declared).toBeGreaterThan(built);
    expect(declared).toBeLessThan(at("restartResumer.takePreviousSession()"));
    expect(declared).toBeLessThan(at("restartResumer.resumeAfterRestart("));
    expect(declared).toBeLessThan(at("scheduleStudioBackgroundTasks()"));
  });

  it("is not declared by the in-process E2E host, which runs no startup load", () => {
    const source = read("tests/e2e/helpers/studio-runtime-test-server.ts");
    expect(source).not.toContain("declareStartupLoad");
    expect(source).not.toContain("scheduleStudioBackgroundTasks");
    expect(source).not.toContain("loadAllAndRegister");
  });
});
