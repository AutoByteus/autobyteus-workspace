import type {
  ApplicationBackendBundleManifest,
  ApplicationBackendSupportedExposures,
  ApplicationExecutionResourceSlotDeclaration,
  ApplicationExecutionResourceKind,
  ApplicationAgentToolDeclaration,
  ApplicationConfigurationFieldDeclaration,
  ApplicationTranslations,
} from "@autobyteus/application-sdk-contracts";

export type ApplicationBundleExecutionResource = {
  kind: ApplicationExecutionResourceKind;
  localId: string;
  definitionId: string;
};

export type ApplicationBackendBundle = {
  manifestPath: string;
  manifestRelativePath: string;
  entryModulePath: string;
  entryModuleRelativePath: string;
  moduleFormat: ApplicationBackendBundleManifest["moduleFormat"];
  distribution: ApplicationBackendBundleManifest["distribution"];
  targetRuntime: ApplicationBackendBundleManifest["targetRuntime"];
  sdkCompatibility: ApplicationBackendBundleManifest["sdkCompatibility"];
  supportedExposures: ApplicationBackendSupportedExposures;
  migrationsDirPath: string | null;
  migrationsDirRelativePath: string | null;
  assetsDirPath: string | null;
  assetsDirRelativePath: string | null;
};

export type ApplicationCatalogEntry = {
  id: string;
  localApplicationId: string;
  projectFolder: string | null;
  packageId: string;
  name: string;
  description: string | null;
  /** The name and description in other languages (autobyteus-1001). */
  translations: ApplicationTranslations | null;
  iconAssetPath: string | null;
  bundleResources: ApplicationBundleExecutionResource[];
  executionResourceSlots: ApplicationExecutionResourceSlotDeclaration[];
  agentTools: readonly ApplicationAgentToolDeclaration[];
  writable: boolean;
};

export type ApplicationBundle = ApplicationCatalogEntry & {
  configurationFields: readonly ApplicationConfigurationFieldDeclaration[];
  /** Extension ids of the manifest's `requiredExtensions` (autobyteus-72). */
  requiredExtensions: readonly string[];
  applicationRootPath: string;
  packageRootPath: string;
  localAgentIds: string[];
  localTeamIds: string[];
  entryHtmlRelativePath: string;
  iconRelativePath: string | null;
  backend: ApplicationBackendBundle;
};

export type ApplicationOwnedDefinitionSource = {
  definitionId: string;
  applicationId: string;
  applicationName: string;
  packageId: string;
  localApplicationId: string;
  localDefinitionId: string;
  applicationRootPath: string;
  packageRootPath: string;
  writable: boolean;
};

export type ValidatedApplicationBundle = {
  localApplicationId: string;
  applicationRootPath: string;
  name: string;
  description: string | null;
  translations: ApplicationTranslations | null;
  iconRelativePath: string | null;
  entryHtmlRelativePath: string;
  executionResourceSlots: ApplicationExecutionResourceSlotDeclaration[];
  agentTools: readonly ApplicationAgentToolDeclaration[];
  configurationFields: readonly ApplicationConfigurationFieldDeclaration[];
  requiredExtensions: readonly string[];
  localAgentIds: string[];
  localTeamIds: string[];
  writable: boolean;
  backend: ApplicationBackendBundle;
};
