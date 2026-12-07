import type { ApplicationBundleService } from "../../application-bundles/services/application-bundle-service.js";
import type { ApplicationLinkTrustStore } from "../stores/application-link-trust-store.js";

/** `GET/PUT /rest/applications/:applicationId/link-settings` (T-API). `askBeforeOpening: false` is a trusted application. */
export type ApplicationLinkSettings = Readonly<{ askBeforeOpening: boolean }>;

/**
 * Link trust T (autobyteus-749, REQ-007): whether AutoByteus asks before an application's link opens. The link box's
 * "Don't ask again" (with Open) trusts an application; the Links switch in its Configure asks again; the catalog
 * transition forgets it when the application leaves the catalog. Only installed applications are trusted, so no row outlives its application.
 */
export class ApplicationLinkTrustService {
  constructor(private readonly dependencies: {
    store: ApplicationLinkTrustStore;
    bundleService: Pick<ApplicationBundleService, "getApplicationById">;
  }) {}

  isTrusted(applicationId: string): boolean {
    return this.dependencies.store.isTrusted(applicationId);
  }

  trust(applicationId: string): void {
    this.dependencies.store.add(applicationId);
  }

  ask(applicationId: string): void {
    this.dependencies.store.remove([applicationId]);
  }

  /** Applications a committed catalog transition no longer lists (removal, an update or reload that drops them). */
  forgetApplications(applicationIds: readonly string[]): void {
    this.dependencies.store.remove(applicationIds);
  }

  async getLinkSettings(applicationId: string): Promise<ApplicationLinkSettings> {
    await this.requireApplication(applicationId);
    return { askBeforeOpening: !this.isTrusted(applicationId) };
  }

  async setLinkSettings(applicationId: string, settings: ApplicationLinkSettings): Promise<ApplicationLinkSettings> {
    await this.requireApplication(applicationId);
    if (settings.askBeforeOpening) this.ask(applicationId);
    else this.trust(applicationId);
    return { askBeforeOpening: !this.isTrusted(applicationId) };
  }

  private async requireApplication(applicationId: string): Promise<void> {
    if (!(await this.dependencies.bundleService.getApplicationById(applicationId))) {
      throw new Error(`Application '${applicationId}' was not found.`);
    }
  }
}
