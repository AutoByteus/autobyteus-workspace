import type { ApplicationHandlerContext } from "./index.js";

const TEST_APPLICATION_ID = "test-application";

/**
 * A handler context for tests (autobyteus-810): only the parts the test gives, plus
 * `requestContext: { applicationId: 'test-application' }` unless the test gives its own. Reading any other part
 * throws, naming the part, so a test never runs against a silent stand-in.
 *
 * ```ts
 * const context = createTestHandlerContext({ storage });
 * await backend.queries.listLeads({ limit: 1 }, context);
 * ```
 */
export const createTestHandlerContext = (
  parts: Partial<ApplicationHandlerContext> = {},
): ApplicationHandlerContext => {
  const provided: Partial<ApplicationHandlerContext> = {
    requestContext: { applicationId: TEST_APPLICATION_ID },
    ...parts,
  };
  return new Proxy(provided, {
    get(target, key) {
      // Symbols and `then` are probes (inspection, `await`), not uses of a context part.
      if (typeof key === "symbol" || key === "then") return undefined;
      if (key in target) return target[key as keyof ApplicationHandlerContext];
      throw new Error(
        `context.${key} is not part of this test context: pass it to createTestHandlerContext({ ${key}: … }).`,
      );
    },
  }) as ApplicationHandlerContext;
};
