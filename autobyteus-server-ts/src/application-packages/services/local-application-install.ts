import path from "node:path";
import type { LocalApplicationInstallAnswer, LocalApplicationInstallRequest } from "@autobyteus/application-sdk-contracts";
import { errorMessage } from "../application-package-error.js";
import type { ApplicationPackageCommandService } from "./application-package-command-service.js";

type ApplicationReadiness = {
  readiness(): { state: "ready" } | { state: "starting" } | { state: "unavailable"; reason: string };
};

const isFolderRequest = (value: unknown): value is LocalApplicationInstallRequest =>
  typeof value === "object" && value !== null && Object.keys(value).length === 1 &&
  "folder" in value && typeof value.folder === "string" && path.isAbsolute(value.folder);

/** A local request may link a built folder, never install an unchecked archive. */
export class LocalApplicationInstall {
  constructor(
    private readonly commands: Pick<ApplicationPackageCommandService, "installOrReloadFolder">,
    private readonly applications: ApplicationReadiness,
  ) {}

  async install(request: unknown): Promise<LocalApplicationInstallAnswer> {
    if (!isFolderRequest(request)) {
      return { error: "REFUSED", message: "Give only an absolute application package folder path." };
    }
    const readiness = this.applications.readiness();
    if (readiness.state === "starting") return { error: "STARTING" };
    if (readiness.state === "unavailable") return { error: "REFUSED", message: readiness.reason };
    try {
      const { done, problem } = await this.commands.installOrReloadFolder(request.folder);
      return { state: done, problem };
    } catch (error) {
      // A linked folder cannot be rolled back. Report what actually failed first.
      const cause = error instanceof AggregateError ? error.errors[0] ?? error : error;
      return { error: "REFUSED", message: errorMessage(cause) };
    }
  }
}
