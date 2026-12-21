import { describe, expect, it, vi } from "vitest";
import { LabelSavedKeysMigration } from "../../../src/app-data-migrations/migrations/label-saved-keys/label-saved-keys-migration.js";
import type { SavedKeyFacts } from "../../../src/app-data-migrations/domain/keyring-index-writer.js";

const OLD = "CLAUDE_AGENT_SDK_AUTH_MODE";
const QWEN = "QWEN_BASE_URL";
const VERTEX = "VERTEX_AI_SEARCH_SERVING_CONFIG";

const fixture = (auth: string) => {
  const settings = new Map([[OLD, auth], [QWEN, "  https://regional.example/v1 "], [VERTEX, "projects/test/serving"]]);
  let index: SavedKeyFacts | null = null;
  const writer = {
    hasIndex: async () => index !== null,
    writeFirstIndex: vi.fn(async (facts: SavedKeyFacts) => { index = facts; }),
  };
  const mover = {
    read: (key: string) => settings.get(key),
    remove: vi.fn((key: string) => { settings.delete(key); }),
  };
  return { migration: new LabelSavedKeysMigration(() => writer, mover), settings, writer, mover };
};

describe("label saved keys (C7)", () => {
  it.each(["auto", "cli", "api-key"])("drops the old Claude mode (%s) and moves both key settings, exactly once", async (auth) => {
    const { migration, writer, settings } = fixture(auth);
    expect((await migration.execute()).status).toBe("SUCCEEDED");
    expect(settings).toEqual(new Map());
    expect(writer.writeFirstIndex).toHaveBeenCalledExactlyOnceWith({
      "provider.qwen.api-key": { baseUrl: "https://regional.example/v1" },
      "search.vertex-ai.api-key": { servingConfig: "projects/test/serving" },
    });
    expect((await migration.execute()).summary.skippedCount).toBe(2);
    expect(writer.writeFirstIndex).toHaveBeenCalledTimes(1);
  });

  it("keeps all source settings through an index failure, then removes them on retry", async () => {
    const { migration, writer, settings } = fixture("api-key");
    writer.writeFirstIndex.mockRejectedValueOnce(new Error("synthetic-private-diagnostic"));
    const failed = await migration.execute();
    expect(failed.status).toBe("FAILED");
    expect(JSON.stringify(failed)).not.toContain("synthetic-private-diagnostic");
    expect(settings.get(OLD)).toBe("api-key");
    expect(settings.has(QWEN)).toBe(true);
    expect(settings.has(VERTEX)).toBe(true);
    expect((await migration.execute()).status).toBe("SUCCEEDED");
    expect(settings).toEqual(new Map());
  });

  it("resumes interrupted cleanup without overwriting an index or re-creating moved settings", async () => {
    const { migration, writer, mover, settings } = fixture("api-key");
    mover.remove.mockImplementationOnce((key) => { settings.delete(key); })
      .mockImplementationOnce(() => { throw new Error("remove failed"); });
    expect((await migration.execute()).status).toBe("FAILED");
    expect(settings.has(OLD)).toBe(false);
    expect(settings.has(QWEN)).toBe(true);
    expect((await migration.execute()).status).toBe("SUCCEEDED");
    expect(settings).toEqual(new Map());
    expect(writer.writeFirstIndex).toHaveBeenCalledOnce();
  });
});
