import type {
  AppDataMigrationDefinition, AppDataMigrationExecutionResult, AppDataMigrationItemDetail, AppDataMigrationItemStatus,
} from "../../domain/app-data-migration-types.js";
import type { KeyringIndexWriter, SavedKeyFacts } from "../../domain/keyring-index-writer.js";
import type { ServerSettingMover } from "../../domain/server-setting-mover.js";

const CLAUDE_AUTH_MODE = "CLAUDE_AGENT_SDK_AUTH_MODE";
const QWEN_BASE_URL = "QWEN_BASE_URL";
const VERTEX_SERVING_CONFIG = "VERTEX_AI_SEARCH_SERVING_CONFIG";

/**
 * autobyteus-779: every provider and search key gets the label "Default" and is in use, in one new encrypted entry; the
 * saved entries themselves stay as they are, so an older build still reads them. The Qwen address and the Vertex AI
 * Search serving config move into their key's record. Claude's old API-key mode is retired.
 *
 * A failed run is repeated at the next start. Keep an existing index and remove the old settings only after
 * reading back the index with their values.
 */
export class LabelSavedKeysMigration implements AppDataMigrationDefinition {
  readonly id = "20261220_label_saved_keys";
  readonly displayName = "Label saved API keys";
  readonly description =
    "Give every saved provider and search key the label \"Default\" and put it in use, with the settings that belong to it.";
  readonly requiredOnStartup = true;
  readonly executionPolicy = "STARTUP_ONLY" as const;

  constructor(
    private readonly keyrings: () => KeyringIndexWriter,
    private readonly settings: ServerSettingMover,
  ) {}

  async execute(): Promise<AppDataMigrationExecutionResult> {
    const details: AppDataMigrationItemDetail[] = [];
    const steps: ReadonlyArray<readonly [string, () => AppDataMigrationItemStatus | Promise<AppDataMigrationItemStatus>]> = [
      ["key-labels", () => this.labelKeys()],
      ["old-settings", () => this.removeOldSettings()],
    ];
    for (const [itemId, step] of steps) {
      try {
        const status = await step();
        details.push({ itemId, status, message: status === "MIGRATED" ? "Done" : "Nothing to do" });
      } catch {
        // The ledger and its log are user-visible. Neither settings nor database diagnostics belong there.
        const message = itemId === "key-labels" ? "Could not read or write the vault index" : "Could not update server settings";
        details.push({ itemId, status: "FAILED", message });
        break;
      }
    }
    const count = (status: AppDataMigrationItemStatus) => details.filter((item) => item.status === status).length;
    const failed = details.find((item) => item.status === "FAILED");
    return {
      status: failed ? "FAILED" : "SUCCEEDED",
      summary: {
        scannedCount: details.length, migratedCount: count("MIGRATED"), skippedCount: count("SKIPPED"),
        failedCount: count("FAILED"), details,
      },
      errorMessage: failed
        ? `The saved keys could not be labelled (${failed.itemId}): ${failed.message}. They are unchanged; the next start tries again.`
        : null,
    };
  }

  private async labelKeys(): Promise<AppDataMigrationItemStatus> {
    const keyrings = this.keyrings();
    if (await keyrings.hasIndex()) return "SKIPPED";
    const baseUrl = this.read(QWEN_BASE_URL);
    const servingConfig = this.read(VERTEX_SERVING_CONFIG);
    const facts: SavedKeyFacts = {
      ...(baseUrl ? { "provider.qwen.api-key": { baseUrl } } : {}),
      ...(servingConfig ? { "search.vertex-ai.api-key": { servingConfig } } : {}),
    };
    await keyrings.writeFirstIndex(facts);
    return "MIGRATED";
  }

  private removeOldSettings(): AppDataMigrationItemStatus {
    const present = [CLAUDE_AUTH_MODE, QWEN_BASE_URL, VERTEX_SERVING_CONFIG]
      .filter((setting) => this.settings.read(setting) !== undefined);
    for (const setting of present) this.settings.remove(setting);
    return present.length ? "MIGRATED" : "SKIPPED";
  }

  private read(setting: string): string | undefined {
    return this.settings.read(setting)?.trim() || undefined;
  }
}
