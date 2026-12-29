import type { ApplicationBundleExecutionResourceRef } from "./execution-resources.js";
import type { ApplicationAgentToolDeclaration } from "./application-agent-tools.js";
import type { ApplicationConfigurationFieldDeclaration } from "./application-configuration.js";
import type { ApplicationTranslations } from "./application-translations.js";

export const APPLICATION_MANIFEST_VERSION = "5" as const;

/**
 * One agent or team the application owns (an entry of `application.json` `executionResourceSlots`). The application
 * always uses it; the node reads only these two keys and ignores any other key an older package still carries.
 */
export type ApplicationExecutionResourceSlotDeclaration = {
  slotKey: string;
  defaultExecutionResourceRef: ApplicationBundleExecutionResourceRef;
};

export type ApplicationManifest = {
  manifestVersion: typeof APPLICATION_MANIFEST_VERSION;
  id: string;
  name: string;
  description?: string | null;
  /** The name and description in other languages (see `application-translations.ts`). */
  translations?: ApplicationTranslations | null;
  icon?: string | null;
  ui: {
    entryHtml: string;
    frontendSdkContractVersion: "7";
  };
  backend: {
    bundleManifest: string;
  };
  executionResourceSlots?: ApplicationExecutionResourceSlotDeclaration[] | null;
  agentTools?: readonly ApplicationAgentToolDeclaration[] | null;
  configurationFields?: readonly ApplicationConfigurationFieldDeclaration[] | null;
  /** Extensions of the node the application needs for part of what it does (see `application-required-extensions.ts`). */
  requiredExtensions?: readonly string[] | null;
};
