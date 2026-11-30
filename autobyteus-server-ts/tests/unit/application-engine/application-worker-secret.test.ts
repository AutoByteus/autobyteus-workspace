import { inspect } from "node:util";
import { describe, expect, it } from "vitest";
import { createApplicationSecret } from "../../../src/application-engine/worker/application-worker-secret.js";

const VALUE = "dummy-secret-value-123";

describe("createApplicationSecret", () => {
  it("gives the plain value only through reveal()", () => {
    expect(createApplicationSecret(VALUE).reveal()).toBe(VALUE);
  });

  it("renders as the redaction marker when stringified, serialized, interpolated or inspected", () => {
    const secret = createApplicationSecret(VALUE);
    const renderings = [
      String(secret),
      `${secret}`,
      `${secret as unknown as string}!`,
      JSON.stringify(secret),
      JSON.stringify({ nested: { secret } }),
      inspect(secret),
      inspect({ secret }),
      JSON.stringify([secret]),
    ];
    for (const rendering of renderings) {
      expect(rendering).toContain("<redacted-secret>");
      expect(rendering).not.toContain(VALUE);
    }
  });

  it("holds the value in a closure: copies and enumeration expose no value", () => {
    const secret = createApplicationSecret(VALUE);
    expect(JSON.stringify({ ...secret })).not.toContain(VALUE);
    expect(Object.values(secret).every((member) => typeof member === "function")).toBe(true);
    expect(Object.isFrozen(secret)).toBe(true);
  });
});
