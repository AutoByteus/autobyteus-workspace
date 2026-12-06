import fs from "node:fs/promises";
import path from "node:path";
import type {
  AppDataMigrationDefinition,
  AppDataMigrationExecutionResult,
  AppDataMigrationItemDetail,
} from "../../domain/app-data-migration-types.js";
import { isReleasedMachineRowWithoutProvider } from "./frozen/released-peer-machine-row.js";

export const PEER_PRIVATE_NETWORK_PROVIDER_MIGRATION_ID = "20261206_peer_private_network_provider";
/** The only released provider of the private network: every released row with a machine was paired through it. */
const RELEASED_PROVIDER = "private-network-tailscale";
const PEERS_ITEM_ID = "remote-collaboration/peers";

/** The row with `provider` right after `account`, where the current store writes it; every other field kept as it is. */
const withProvider = (row: Record<string, unknown>): Record<string, unknown> => {
  const entries = Object.entries(row).filter(([key]) => key !== "provider");
  const at = entries.findIndex(([key]) => key === "account");
  entries.splice(at < 0 ? entries.findIndex(([key]) => key === "machine") + 1 : at + 1, 0, ["provider", RELEASED_PROVIDER]);
  return Object.fromEntries(entries);
};

/**
 * `20261206_peer_private_network_provider` (autobyteus-737, REQ-012; design-spec SR-003): a peer paired over the private
 * network keeps which provider's network its `machine` and `account` belong to. Every row of
 * `<data>/remote-collaboration/peers.json` with a `machine` and no `provider` gets `provider: "private-network-tailscale"`
 * (the only released provider); every other row is left exactly as it is: a pair by plain address (no machine) needs no
 * provider, and a row that names one is current. The file is rewritten once, atomically, with its mode (0600). A file
 * that cannot be read is left as it is (the current reader then reports it). Running it again changes nothing.
 * It runs at startup before the peers are read, gates nothing and holds nothing back.
 */
export class PeerPrivateNetworkProviderMigration implements AppDataMigrationDefinition {
  readonly id = PEER_PRIVATE_NETWORK_PROVIDER_MIGRATION_ID;
  readonly displayName = "Peer private-network provider migration";
  readonly description = "Names the provider (private-network-tailscale) of every peer paired over the private network in peers.json.";
  /** Runs at every start until it succeeds; a failure is logged and gates nothing (no capability is held back). */
  readonly requiredOnStartup = true;
  /** Only at startup: the peer directory keeps peers.json in memory once the server runs. */
  readonly executionPolicy = "STARTUP_ONLY" as const;

  constructor(private readonly appDataDir: string) {}

  async execute(): Promise<AppDataMigrationExecutionResult> {
    const detail = await this.migratePeers();
    return {
      status: detail.status === "FAILED" ? "FAILED" : "SUCCEEDED",
      summary: {
        scannedCount: 1,
        migratedCount: detail.status === "MIGRATED" ? 1 : 0,
        skippedCount: detail.status === "SKIPPED" ? 1 : 0,
        failedCount: detail.status === "FAILED" ? 1 : 0,
        details: [detail],
      },
      errorMessage: detail.status === "FAILED" ? detail.message : null,
    };
  }

  private async migratePeers(): Promise<AppDataMigrationItemDetail> {
    const filePath = path.join(this.appDataDir, "remote-collaboration", "peers.json");
    const result = (status: AppDataMigrationItemDetail["status"], message: string): AppDataMigrationItemDetail =>
      ({ itemId: PEERS_ITEM_ID, filePath, status, message });
    try {
      let raw: string;
      let mode: number;
      try {
        [raw, mode] = await Promise.all([fs.readFile(filePath, "utf-8"), fs.stat(filePath).then((stat) => stat.mode & 0o777)]);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return result("SKIPPED", "No peers file.");
        throw error;
      }
      let value: unknown;
      try { value = JSON.parse(raw); } catch (error) {
        return result("FAILED", `peers.json is not JSON (${error instanceof Error ? error.message : String(error)}); it was left as it is.`);
      }
      const rows = (value as { peers?: unknown } | null)?.peers;
      if (!value || typeof value !== "object" || Array.isArray(value) || !Array.isArray(rows)) {
        return result("FAILED", "peers.json has no peers list; it was left as it is.");
      }
      let converted = 0;
      const next = rows.map((row) => {
        if (!isReleasedMachineRowWithoutProvider(row)) return row;
        converted += 1;
        return withProvider(row);
      });
      if (converted === 0) return result("SKIPPED", "Every peer paired over the private network already names its provider.");
      await this.writeAtomically(filePath, `${JSON.stringify({ ...(value as Record<string, unknown>), peers: next }, null, 2)}\n`, mode || 0o600);
      return result("MIGRATED", `${converted} peer(s) paired over the private network now name the provider ${RELEASED_PROVIDER}.`);
    } catch (error) {
      return result("FAILED", error instanceof Error ? error.message : String(error));
    }
  }

  /** A temporary file in the same folder with the file's mode, then a rename over the target. */
  private async writeAtomically(filePath: string, content: string, mode: number): Promise<void> {
    const temporary = path.join(path.dirname(filePath), `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`);
    try {
      await fs.writeFile(temporary, content, { encoding: "utf-8", mode });
      await fs.chmod(temporary, mode);
      await fs.rename(temporary, filePath);
    } catch (error) {
      await fs.rm(temporary, { force: true });
      throw error;
    }
  }
}
