import type {
  ApplicationRequiredExtension,
  ApplicationRequiredExtensionState,
} from "@autobyteus/application-sdk-contracts";
import type { ApplicationBundleService } from "../../application-bundles/services/application-bundle-service.js";
import { isExtensionReady, type ExtensionItem, type ExtensionList } from "../../extensions/domain/extension-item.js";
import type { ExtensionManager } from "../../extensions/services/extension-manager.js";

/** What each composition root gives the application runtime: Studio's extensions, or none (the standalone host). */
export type ApplicationExtensionsHost =
  | Readonly<{ kind: "studio"; extensions: Pick<ExtensionManager, "list"> }>
  | Readonly<{ kind: "standalone" }>;

const stateOf = (item: ExtensionItem | undefined, list: ExtensionList): ApplicationRequiredExtensionState => {
  // A verified catalog without the id offers it to no node of this kind; without one, installing may still find it.
  if (!item) return list.catalog === "verified" ? "notAvailable" : "notInstalled";
  if (item.state === "notAvailableHere") {
    return item.notAvailableReason === "newerAutoByteus" ? "needsNewerAutoByteus" : "notAvailable";
  }
  if (item.state === "notInstalled") return "notInstalled";
  if (item.state === "installed" && !item.enabled) return "off";
  return isExtensionReady(item) ? "ready" : "notReady";
};

const statusOf = (id: string, list: ExtensionList): ApplicationRequiredExtension => {
  const item = list.extensions.find((candidate) => candidate.id === id);
  const translations = Object.entries(item?.translations ?? {});
  return {
    id,
    name: item?.name ?? id,
    nameTranslations: translations.length
      ? Object.fromEntries(translations.map(([locale, text]) => [locale, text.name]))
      : null,
    state: stateOf(item, list),
  };
};

/**
 * What an application's `requiredExtensions` are on this host (autobyteus-72). It only informs the application's
 * screens and page: no launch or run asks it.
 */
export class ApplicationRequiredExtensionService {
  constructor(private readonly dependencies: Readonly<{
    applications: Pick<ApplicationBundleService, "getApplicationById">;
    host: ApplicationExtensionsHost;
  }>) {}

  /** In declared order; `[]` for an application that declares none. */
  async list(applicationId: string): Promise<ApplicationRequiredExtension[]> {
    const application = await this.dependencies.applications.getApplicationById(applicationId);
    if (!application) throw new Error(`Application '${applicationId}' was not found.`);
    const ids = application.requiredExtensions;
    if (ids.length === 0) return [];
    const { host } = this.dependencies;
    if (host.kind === "standalone") {
      return ids.map((id) => ({ id, name: id, nameTranslations: null, state: "notAvailable" }));
    }
    let list = await host.extensions.list({ refreshCatalog: false });
    // The catalog in memory may be empty or old: fetch it once, only when a declared id is not listed.
    if (ids.some((id) => !list.extensions.some((item) => item.id === id))) {
      list = await host.extensions.list({ refreshCatalog: true });
    }
    return ids.map((id) => statusOf(id, list));
  }
}
