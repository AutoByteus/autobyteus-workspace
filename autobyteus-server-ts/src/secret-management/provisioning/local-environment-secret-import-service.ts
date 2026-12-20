import path from 'node:path';
import { SecretValue } from 'autobyteus-ts/secrets/secret-value.js';
import {
  ApplicationDatabaseLocation,
} from '../../config/application-database-location.js';
import { isKeyringId, providerCredentialCatalog } from '../catalog/provider-credential-catalog.js';
import { SecretVaultInspectionService } from '../services/secret-vault-inspection-service.js';
import {
  LocalEnvironmentSourceReader,
  type LocalEnvironmentSourceReadResult,
} from './local-environment-source-reader.js';
import {
  LocalEnvironmentSecretImportError,
  type ImportRequest,
  type LocalEnvironmentSecretImportPlan,
  type LocalEnvironmentSecretImportResult,
} from './local-environment-secret-import.js';
import { openWritableVaultTarget, type WritableVaultTarget } from './writable-vault-target.js';

/**
 * Decides whether a previewed import may write to its target. It resolves to
 * continue, or throws `LocalEnvironmentSecretImportError` to refuse. The
 * `secrets:import` CLI asks on a terminal; `test-vault setup` confirms only
 * its own validated test-vault target.
 */
export interface LocalImportDecisionPort {
  confirm(
    targetLocation: ApplicationDatabaseLocation,
    plan: LocalEnvironmentSecretImportPlan,
  ): Promise<void>;
}

export type LocalImportInspectorFactory = (
  targetLocation: ApplicationDatabaseLocation,
) => Pick<SecretVaultInspectionService, 'inspectImportTarget'>;

export type LocalImportExecutionRuntimeFactory = (
  targetLocation: ApplicationDatabaseLocation,
) => Promise<WritableVaultTarget>;

export class LocalEnvironmentSecretImportService {
  constructor(
    private readonly sourceReader = new LocalEnvironmentSourceReader(),
    private readonly inspectorFactory: LocalImportInspectorFactory = (targetLocation) =>
      new SecretVaultInspectionService(targetLocation),
    private readonly executionRuntimeFactory: LocalImportExecutionRuntimeFactory =
      openWritableVaultTarget,
  ) {}

  async preview(request: ImportRequest): Promise<LocalEnvironmentSecretImportPlan> {
    this.validateRequest(request);
    if (!request.dryRun) throw new LocalEnvironmentSecretImportError('IMPORT_OPTIONS_INVALID');
    const source = await this.sourceReader.read(request.sourcePath);
    try {
      return await this.inspectSource(source, request.targetLocation, request.overwrite);
    } finally {
      source.release();
    }
  }

  async execute(
    request: ImportRequest,
    decision: LocalImportDecisionPort,
  ): Promise<LocalEnvironmentSecretImportResult> {
    this.validateRequest(request);
    if (request.dryRun) throw new LocalEnvironmentSecretImportError('IMPORT_OPTIONS_INVALID');
    const source = await this.sourceReader.read(request.sourcePath);
    try {
      const plan = await this.inspectSource(
        source,
        request.targetLocation,
        request.overwrite,
      );
      if (
        plan.targetIdentity !== request.targetLocation.databasePath
        || plan.counts.blocked > 0
      ) {
        throw new LocalEnvironmentSecretImportError('IMPORT_TARGET_NOT_READY');
      }
      await decision.confirm(request.targetLocation, plan);
      const execution = await this.executionRuntimeFactory(request.targetLocation);
      try {
        if ((await execution.runtime.getHealth()).state !== 'READY') {
          throw new LocalEnvironmentSecretImportError('IMPORT_TARGET_CHANGED');
        }
        const { entries, ownKeyrings } = execution.runtime.requireOwners();
        const skipped = new Set(plan.entries
          .filter(({ plannedAction }) => plannedAction === 'SKIP_CONFIGURED')
          .map(({ secretId }) => String(secretId)));
        const imports = source.credentials
          .filter(({ secretId }) => !skipped.has(String(secretId)))
          .map(({ secretId, valueBytes }) => ({
            id: secretId, value: SecretValue.fromString(valueBytes.toString('utf8')),
          }));
        if (await ownKeyrings.hasIndex()) {
          await ownKeyrings.importSavedKeys(
            imports.filter(({ id }) => isKeyringId(id)).map(({ id, value }) => ({ keyring: id, value })),
            imports.filter(({ id }) => !isKeyringId(id)),
          );
        } else {
          // A vault from before labels, or a new one: the next start labels what it finds.
          await entries.write({ save: imports });
        }
        return {
          targetIdentity: plan.targetIdentity,
          targetState: 'READY',
          secretIds: source.credentials.map((credential) => credential.secretId)
            .sort((left, right) => String(left).localeCompare(String(right))),
          configuredCount: plan.counts.create,
          skippedCount: plan.counts.skipConfigured,
          replacedCount: plan.counts.replace,
          instructionCode: 'NONE',
        };
      } catch (error) {
        if (error instanceof LocalEnvironmentSecretImportError) throw error;
        throw new LocalEnvironmentSecretImportError('IMPORT_BATCH_FAILED');
      } finally {
        await execution.close();
      }
    } finally {
      source.release();
    }
  }

  private async inspectSource(
    source: LocalEnvironmentSourceReadResult,
    targetLocation: ApplicationDatabaseLocation,
    overwrite: boolean,
  ): Promise<LocalEnvironmentSecretImportPlan> {
    const secretIds = source.credentials.map((credential) => credential.secretId);
    if (
      new Set(secretIds.map(String)).size !== secretIds.length
      || secretIds.some((id) => !providerCredentialCatalog.isKnownSecretId(id))
    ) {
      throw new LocalEnvironmentSecretImportError('IMPORT_MAPPING_INVALID');
    }
    return this.inspectorFactory(targetLocation).inspectImportTarget(secretIds, overwrite);
  }

  private validateRequest(request: ImportRequest): void {
    const keys = request && typeof request === 'object' ? Object.keys(request).sort() : [];
    const exactKeys = ['dryRun', 'overwrite', 'sourcePath', 'targetLocation'];
    if (
      keys.length !== exactKeys.length
      || keys.some((key, index) => key !== exactKeys[index])
      || typeof request.sourcePath !== 'string'
      || !path.isAbsolute(request.sourcePath)
      || !(request.targetLocation instanceof ApplicationDatabaseLocation)
      || !Object.isFrozen(request.targetLocation)
      || typeof request.dryRun !== 'boolean'
      || typeof request.overwrite !== 'boolean'
    ) {
      throw new LocalEnvironmentSecretImportError('IMPORT_OPTIONS_INVALID');
    }
  }
}
