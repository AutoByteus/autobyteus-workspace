import { describe, expect, it } from "vitest";
import { defineApplication, type ApplicationHandlerContext } from "../src/index.js";
import { createTestHandlerContext } from "../src/testing.js";

const backend = defineApplication({
  definitionContractVersion: "7",
  queries: {
    root: async (_input: undefined, context) => context.storage.rootPath,
    whoAsks: async (_input: undefined, context) => context.requestContext?.applicationId ?? null,
  },
  commands: {
    notify: async (input: { topic: string }, context) => {
      await context.publishNotification(input.topic, null);
      return { notified: input.topic };
    },
  },
});

describe("createTestHandlerContext", () => {
  it("gives a handler the parts the test passes", async () => {
    const storage = { rootPath: "/tmp/app" } as ApplicationHandlerContext["storage"];
    await expect(backend.queries.root(undefined, createTestHandlerContext({ storage }))).resolves.toBe("/tmp/app");
  });

  it("names the test application unless the test gives a request context", async () => {
    await expect(backend.queries.whoAsks(undefined, createTestHandlerContext())).resolves.toBe("test-application");
    await expect(backend.queries.whoAsks(undefined, createTestHandlerContext({ requestContext: null })))
      .resolves.toBeNull();
  });

  it("fails by name on a part the test did not give", async () => {
    await expect(backend.commands.notify({ topic: "t" }, createTestHandlerContext())).rejects.toThrow(
      "context.publishNotification is not part of this test context: pass it to createTestHandlerContext({ publishNotification: … }).",
    );
  });

  it("can be awaited and inspected without counting as a use", async () => {
    const context = createTestHandlerContext();
    await expect(Promise.resolve(context)).resolves.toBe(context);
    expect(String(Object.prototype.toString.call(context))).toBe("[object Object]");
  });
});
