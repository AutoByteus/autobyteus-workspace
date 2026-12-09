import { registerPublishArtifactsTool } from "./publish-artifacts-tool.js";
import type { PublishedArtifactPublicationService } from "../../services/published-artifacts/published-artifact-publication-service.js";

/** Registers `publish_artifacts` over the process's one publisher (autobyteus-80), which the tool loader passes. */
export function registerPublishedArtifactTools(
  publicationService: PublishedArtifactPublicationService,
): void {
  if (!publicationService) throw new Error("The published artifact tools need the process's artifact publisher.");
  registerPublishArtifactsTool(publicationService);
}
