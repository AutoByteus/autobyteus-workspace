import { SecretValue } from "autobyteus-ts/secrets/secret-value.js";
import {
  ApplicationConfigurationError,
  validateApplicationConfigurationValue,
  type ApplicationConfigurationChange,
  type ApplicationConfigurationFieldDeclaration,
  type ApplicationConfigurationFieldView,
  type ApplicationConfigurationReadinessIssue,
  type ApplicationConfigurationSnapshot,
  type ApplicationConfigurationValue,
  type ApplicationConfigurationValueFieldDeclaration,
  type ApplicationConfigurationView,
} from "@autobyteus/application-sdk-contracts";
import type { ApplicationBundleService } from "../../application-bundles/services/application-bundle-service.js";
import {
  ApplicationConfigurationSecrets,
} from "./application-configuration-secrets.js";
import {
  ApplicationConfigurationValueStore,
  type ApplicationConfigurationRow,
  type ApplicationConfigurationRowWrite,
} from "./application-configuration-value-store.js";

const logger = {
  warn: (...args: unknown[]) => console.warn(...args),
};

/** A save refused before anything was written. Messages are built from declarations only, never from a value. */
export class ApplicationConfigurationChangeError extends Error {
  constructor(readonly issues: readonly { fieldKey: string; message: string }[]) {
    super(issues.map((issue) => issue.message).join(" "));
    this.name = "ApplicationConfigurationChangeError";
  }
}

/** A phone asked to set or clear a secret field: secrets change on the owner's computer only (autobyteus-781). */
export class ApplicationSecretOwnerOnlyError extends Error {
  readonly code = "APPLICATION_SECRET_OWNER_ONLY";

  constructor() {
    super("Keys change in AutoByteus on the computer.");
    this.name = "ApplicationSecretOwnerOnlyError";
  }
}

export class ApplicationConfigurationApplicationNotFoundError extends Error {
  constructor(applicationId: string) {
    super(`Application '${applicationId}' was not found.`);
    this.name = "ApplicationConfigurationApplicationNotFoundError";
  }
}

type SavedValue =
  | { kind: "ABSENT" }
  | { kind: "PARSED"; value: unknown }
  | { kind: "UNREADABLE" };

const savedValueOf = (row: ApplicationConfigurationRow | undefined): SavedValue => {
  if (!row || row.valueJson === null) return { kind: "ABSENT" };
  try {
    return { kind: "PARSED", value: JSON.parse(row.valueJson) as unknown };
  } catch {
    return { kind: "UNREADABLE" };
  }
};

const isEmptyValue = (value: unknown): boolean =>
  value === null || value === "" || (Array.isArray(value) && value.length === 0);

/**
 * The one owner of an application's configuration: the declarations (from the catalog), the saved rows, the vault
 * references of secret fields, the Studio view with its readiness, the save order, the backend snapshot and
 * resolution, and the removal of gone applications' secrets. The application ID is always the host's.
 */
export class ApplicationConfigurationService {
  constructor(
    private readonly dependencies: {
      bundleService: Pick<ApplicationBundleService, "getApplicationById">;
      store: ApplicationConfigurationValueStore;
      secrets: ApplicationConfigurationSecrets;
    },
  ) {}

  async getView(applicationId: string): Promise<ApplicationConfigurationView> {
    const fields = await this.requireFields(applicationId);
    return this.buildView(fields, await this.rowsByKey(applicationId));
  }

  /**
   * Validates every change against the current declaration, saves new secrets to the vault, writes all rows in one
   * transaction, then removes the entries the rows no longer reference. Nothing is written when a change is invalid.
   */
  async saveChanges(
    applicationId: string,
    changes: readonly ApplicationConfigurationChange[],
  ): Promise<ApplicationConfigurationView> {
    const fields = await this.requireFields(applicationId);
    this.validateChanges(fields, changes);

    const created: string[] = [];
    let replaced: string[];
    try {
      const writes: ApplicationConfigurationRowWrite[] = [];
      for (const change of changes) {
        if (change.action === "SET_VALUE") {
          writes.push({ fieldKey: change.key, kind: "VALUE", valueJson: JSON.stringify(change.value) });
        } else if (change.action === "SET_SECRET") {
          const reference = String(await this.dependencies.secrets.save(SecretValue.fromString(change.secret)));
          created.push(reference);
          writes.push({ fieldKey: change.key, kind: "SECRET", vaultSecretId: reference });
        } else {
          writes.push({ fieldKey: change.key, kind: "CLEAR" });
        }
      }
      replaced = await this.dependencies.store.applyWrites(applicationId, writes);
    } catch (error) {
      await this.dependencies.secrets.remove(created);
      throw error;
    }
    await this.dependencies.secrets.remove(replaced);
    return this.buildView(fields, await this.rowsByKey(applicationId));
  }

  /**
   * A paired phone's save (autobyteus-781): the same save, refused whole when it sets a secret or clears a secret field,
   * so a phone never writes a secret and nothing of a refused save is written.
   */
  async saveNonSecretChanges(
    applicationId: string,
    changes: readonly ApplicationConfigurationChange[],
  ): Promise<ApplicationConfigurationView> {
    const secretKeys = new Set((await this.requireFields(applicationId))
      .filter((field) => field.kind === "secret").map((field) => field.key));
    if (changes.some((change) => change.action === "SET_SECRET" || (change.action === "CLEAR" && secretKeys.has(change.key)))) {
      throw new ApplicationSecretOwnerOnlyError();
    }
    return this.saveChanges(applicationId, changes);
  }

  /** The values (null: no valid value) and secret states the application's backend sees. */
  async readForBackend(applicationId: string): Promise<ApplicationConfigurationSnapshot> {
    const view = await this.getView(applicationId);
    const values: Record<string, ApplicationConfigurationValue | null> = {};
    const secrets: Record<string, "SET" | "NOT_SET" | "UNAVAILABLE"> = {};
    for (const { field, state } of view.fields) {
      if (state.kind === "SECRET") secrets[field.key] = state.secretState;
      else values[field.key] = state.issue ? null : state.value;
    }
    return { values, secrets };
  }

  /** The plain value of one declared secret field. Throws `ApplicationConfigurationError`. */
  async resolveSecretForBackend(applicationId: string, key: string): Promise<string> {
    const fields = await this.requireFields(applicationId);
    const field = fields.find((candidate) => candidate.key === key);
    if (!field || field.kind !== "secret") {
      throw new ApplicationConfigurationError("NOT_DECLARED", `'${key}' is not a declared secret field.`);
    }
    const reference = (await this.rowsByKey(applicationId)).get(key)?.vaultSecretId;
    if (!reference) throw new ApplicationConfigurationError("NOT_SET", "The secret is not set.");
    return this.dependencies.secrets.resolve(reference);
  }

  /**
   * After a committed package removal, package reload or single-application reload: for each gone application (no
   * longer in its package, valid or invalid), removes every vault entry its secret rows reference, then deletes the
   * secret rows. Value rows stay. Never throws: a failure is logged and the transition stands.
   */
  async removeSecretsOfGoneApplications(applicationIds: readonly string[]): Promise<void> {
    for (const applicationId of applicationIds) {
      try {
        const references = await this.dependencies.store.listSecretReferencesOfExisting(applicationId);
        await this.dependencies.secrets.remove(references);
        await this.dependencies.store.deleteSecretRowsOfExisting(applicationId);
      } catch (error) {
        const reason = error instanceof Error ? error.name : "error";
        logger.warn(`Could not remove the configuration secrets of gone application '${applicationId}' (${reason}).`);
      }
    }
  }

  private async requireFields(applicationId: string): Promise<readonly ApplicationConfigurationFieldDeclaration[]> {
    const bundle = await this.dependencies.bundleService.getApplicationById(applicationId);
    if (!bundle) throw new ApplicationConfigurationApplicationNotFoundError(applicationId);
    return bundle.configurationFields;
  }

  private async rowsByKey(applicationId: string): Promise<Map<string, ApplicationConfigurationRow>> {
    return new Map((await this.dependencies.store.listRows(applicationId)).map((row) => [row.fieldKey, row]));
  }

  private validateChanges(
    fields: readonly ApplicationConfigurationFieldDeclaration[],
    changes: readonly ApplicationConfigurationChange[],
  ): void {
    const byKey = new Map(fields.map((field) => [field.key, field]));
    const seen = new Set<string>();
    const issues: { fieldKey: string; message: string }[] = [];
    for (const change of changes) {
      const field = byKey.get(change.key);
      if (!field) {
        issues.push({ fieldKey: String(change.key), message: `'${String(change.key)}' is not a declared configuration field.` });
        continue;
      }
      if (seen.has(change.key)) {
        issues.push({ fieldKey: change.key, message: `${field.label} is changed more than once.` });
        continue;
      }
      seen.add(change.key);
      if (change.action === "SET_VALUE") {
        if (field.kind === "secret") {
          issues.push({ fieldKey: change.key, message: `${field.label} is a secret; it is set with a secret change.` });
        } else {
          const issue = validateApplicationConfigurationValue(field, change.value);
          if (issue) issues.push({ fieldKey: change.key, message: issue.message });
        }
      } else if (change.action === "SET_SECRET") {
        if (field.kind !== "secret") issues.push({ fieldKey: change.key, message: `${field.label} is not a secret field.` });
        else if (typeof change.secret !== "string" || !change.secret) {
          issues.push({ fieldKey: change.key, message: `${field.label} needs a non-empty secret.` });
        }
      } else if ((change as { action: unknown }).action !== "CLEAR") {
        issues.push({ fieldKey: field.key, message: `${field.label} has an unsupported change.` });
      }
    }
    if (issues.length > 0) throw new ApplicationConfigurationChangeError(issues);
  }

  private async buildView(
    fields: readonly ApplicationConfigurationFieldDeclaration[],
    rows: ReadonlyMap<string, ApplicationConfigurationRow>,
  ): Promise<ApplicationConfigurationView> {
    const views: ApplicationConfigurationFieldView[] = [];
    const issues: ApplicationConfigurationReadinessIssue[] = [];
    for (const field of fields) {
      const row = rows.get(field.key);
      if (field.kind === "secret") {
        const secretState = await this.dependencies.secrets.stateOf(row?.vaultSecretId ?? null);
        if (field.required && secretState === "NOT_SET") {
          issues.push({ fieldKey: field.key, code: "SECRET_NOT_SET", message: `${field.label} is not set.` });
        } else if (field.required && secretState === "UNAVAILABLE") {
          issues.push({
            fieldKey: field.key,
            code: "SECRET_UNAVAILABLE",
            message: `${field.label} cannot be read: the secret vault is not available.`,
          });
        }
        views.push({ field, state: { kind: "SECRET", secretState } });
        continue;
      }
      views.push({ field, state: this.valueState(field, row, issues) });
    }
    return { fields: views, readiness: { status: issues.length > 0 ? "INCOMPLETE" : "READY", issues } };
  }

  private valueState(
    field: ApplicationConfigurationValueFieldDeclaration,
    row: ApplicationConfigurationRow | undefined,
    issues: ApplicationConfigurationReadinessIssue[],
  ): ApplicationConfigurationFieldView["state"] {
    const saved = savedValueOf(row);
    if (saved.kind !== "ABSENT") {
      const issue = saved.kind === "UNREADABLE"
        ? { code: "INVALID_VALUE" as const, message: `The saved value of ${field.label} cannot be read.` }
        : validateApplicationConfigurationValue(field, saved.value);
      const value = saved.kind === "PARSED" ? saved.value as ApplicationConfigurationValue : null;
      if (issue) {
        issues.push({ fieldKey: field.key, code: "INVALID_VALUE", message: issue.message });
      } else if (field.required && isEmptyValue(value)) {
        issues.push({ fieldKey: field.key, code: "REQUIRED_MISSING", message: `${field.label} is required.` });
      }
      return { kind: "VALUE", source: "SAVED", value, issue };
    }
    if (field.default !== undefined) {
      return { kind: "VALUE", source: "DEFAULT", value: field.default, issue: null };
    }
    if (field.required) {
      issues.push({ fieldKey: field.key, code: "REQUIRED_MISSING", message: `${field.label} is required.` });
    }
    return { kind: "VALUE", source: "NONE", value: null, issue: null };
  }
}
