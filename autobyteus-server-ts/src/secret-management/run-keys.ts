import type { KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import type { ResolvedKey } from "autobyteus-ts/secrets/resolved-key.js";
import { SecretVaultError } from "autobyteus-ts/secrets/vault/secret-vault-types.js";
import type { SecretConsumerIdentity } from "./domain/secret-id.js";
import type { SecretManagementService } from "./services/secret-management-service.js";

type KeysOfRun = {
  /** One key per keyring, or the lookup that will give it. */
  readonly taken: Map<string, Promise<ResolvedKey>>;
  problem: KeyProblem | null;
};

/**
 * The keys a run works with (REQ-003): the first call takes the key in use, and the run keeps it until it stops,
 * whatever the owner chooses meanwhile. A refused key and a failed lookup are not kept, so a continued run takes the
 * key in use now. In memory only; the run managers release a run's keys together with its pass.
 */
export class RunKeys {
  private readonly runs = new Map<string, KeysOfRun>();

  constructor(
    private readonly management: () => Pick<SecretManagementService, "keyringOf" | "resolveKey" | "askAnew">,
  ) {}

  async keyFor(runId: string, consumer: SecretConsumerIdentity): Promise<ResolvedKey> {
    const management = this.management();
    const keyring = management.keyringOf(consumer);
    if (!keyring) throw new Error("RUN_KEY_WITHOUT_KEYRING: this consumer has a single secret, not labelled keys.");
    const run = this.runs.get(runId) ?? { taken: new Map(), problem: null };
    this.runs.set(runId, run);
    const held = run.taken.get(keyring);
    if (held) {
      const key = await held;
      run.problem = null;
      return key;
    }
    const lookup = management.resolveKey(consumer);
    run.taken.set(keyring, lookup);
    try {
      const key = await lookup;
      run.problem = null;
      return key;
    } catch (error) {
      if (run.taken.get(keyring) === lookup) run.taken.delete(keyring);
      run.problem = error instanceof SecretVaultError ? error.keyProblem ?? null : null;
      throw error;
    }
  }

  /** Drops exactly this key: a late refusal of a key the run no longer holds changes nothing. */
  async noteRefusedByProvider(runId: string, key: ResolvedKey): Promise<void> {
    const run = this.runs.get(runId);
    const held = run?.taken.get(key.keyring);
    if (!run || !held || await held.catch(() => null) !== key || run.taken.get(key.keyring) !== held) return;
    run.taken.delete(key.keyring);
    if (key.vault) this.management().askAnew();
    run.problem = { problem: "KEY_REJECTED_BY_PROVIDER", keyring: key.keyring, label: key.label, vault: key.vault };
  }

  /** The ID of the key the run holds of this keyring; `null` when it holds none or the lookup fails. Changes nothing. */
  async heldOrganizationIdOf(runId: string, keyring: string): Promise<string | null> {
    const held = this.runs.get(runId)?.taken.get(keyring);
    return held ? held.then((key) => key.organizationId, () => null) : null;
  }

  /** Why the run's last key request failed, or that the provider refused its key; `null` after a good one. */
  problemOf(runId: string): KeyProblem | null {
    return this.runs.get(runId)?.problem ?? null;
  }

  /** The run has stopped. Idempotent. */
  release(runId: string): void {
    this.runs.delete(runId);
  }
}
