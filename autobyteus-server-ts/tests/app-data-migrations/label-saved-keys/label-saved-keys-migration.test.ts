import { describe, expect, it, vi } from "vitest";
import { LabelSavedKeysMigration } from "../../../src/app-data-migrations/migrations/label-saved-keys/label-saved-keys-migration.js";
import { ProviderOrganizationsMigration } from "../../../src/app-data-migrations/migrations/provider-organizations/provider-organizations-migration.js";
import { LABELLED_KEYS, readLabelledKeys } from "../../../src/app-data-migrations/frozen/released-labelled-keys.js";

const OLD = "CLAUDE_AGENT_SDK_AUTH_MODE";
const QWEN = "QWEN_BASE_URL";
const VERTEX = "VERTEX_AI_SEARCH_SERVING_CONFIG";

const fixture = (auth: string) => {
  const settings = new Map([[OLD, auth], [QWEN, "  https://regional.example/v1 "], [VERTEX, "projects/test/serving"]]);
  const records = new Map<string, string>();
  const entries = ["provider.qwen.api-key", "search.vertex-ai.api-key"];
  const writer = {
    has: async (id: string) => records.has(id) || entries.includes(id),
    read: async (id: string) => records.get(id)!,
    write: vi.fn(async (changes: ReadonlyArray<{ id: string; text: string }>) => {
      for (const change of changes) records.set(change.id, change.text);
    }),
  };
  const mover = {
    read: (key: string) => settings.get(key),
    remove: vi.fn((key: string) => { settings.delete(key); }),
  };
  return { migration: new LabelSavedKeysMigration(() => writer, entries, mover), records, settings, writer, mover };
};

describe("label saved keys (C7)", () => {
  it.each(["auto", "cli", "api-key"])("drops the old Claude mode (%s) and moves both key settings, exactly once", async (auth) => {
    const { migration, records, writer, settings } = fixture(auth);
    expect((await migration.execute()).status).toBe("SUCCEEDED");
    expect(settings).toEqual(new Map());
    const index = readLabelledKeys(records.get(LABELLED_KEYS)!);
    expect(index.keyrings["provider.qwen.api-key"]?.keys[0]?.baseUrl).toBe("https://regional.example/v1");
    expect(index.keyrings["search.vertex-ai.api-key"]?.keys[0]?.servingConfig).toBe("projects/test/serving");
    expect((await migration.execute()).summary.skippedCount).toBe(2);
    expect(writer.write).toHaveBeenCalledTimes(1);
  });

  it("keeps all source settings through an index failure, then removes them on retry", async () => {
    const { migration, writer, settings } = fixture("api-key");
    writer.write.mockRejectedValueOnce(new Error("synthetic-private-diagnostic"));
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
    const { migration, writer, mover, settings, records } = fixture("api-key");
    mover.remove.mockImplementationOnce((key) => { settings.delete(key); })
      .mockImplementationOnce(() => { throw new Error("remove failed"); });
    expect((await migration.execute()).status).toBe("FAILED");
    const original = records.get(LABELLED_KEYS)!;
    expect(settings.has(OLD)).toBe(false);
    expect(settings.has(QWEN)).toBe(true);
    expect((await migration.execute()).status).toBe("SUCCEEDED");
    expect(settings).toEqual(new Map());
    expect(writer.write).toHaveBeenCalledOnce();
    expect((await new ProviderOrganizationsMigration(() => writer).execute()).status).toBe("SUCCEEDED");
    expect(records.get(LABELLED_KEYS)).toBe(original);
    const qwen = "provider.qwen.api-key";
    const originalId = readLabelledKeys(original).keyrings[qwen]!.inUse;
    const converted = JSON.parse(records.get("vault.provider-organizations")!);
    expect(converted.keyrings[qwen]).toEqual({ inUse: originalId, organizations: [{
      id: originalId, label: "Default", entryId: qwen, key: { addedAt: null, baseUrl: "https://regional.example/v1" },
    }] });
  });
});
