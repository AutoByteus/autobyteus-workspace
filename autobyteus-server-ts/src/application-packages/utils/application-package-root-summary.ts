import fs from "node:fs";
import path from "node:path";
import type { ApplicationPackageSummary } from "../types.js";

const countDefinitionsInDir = (directoryPath: string, fileName: string): number => {
  if (!fs.existsSync(directoryPath)) {
    return 0;
  }

  let entries: fs.Dirent[] = [];
  try {
    entries = fs.readdirSync(directoryPath, { withFileTypes: true });
  } catch {
    return 0;
  }

  let count = 0;
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith("_")) {
      continue;
    }
    if (fs.existsSync(path.join(directoryPath, entry.name, fileName))) {
      count += 1;
    }
  }
  return count;
};

/** An application package folder holds its applications under `applications/`. */
export const validateApplicationPackageRoot = (packageRoot: string): void => {
  const applicationsDir = path.join(packageRoot, "applications");
  if (!fs.existsSync(applicationsDir) || !fs.statSync(applicationsDir).isDirectory()) {
    throw new Error("This folder is not an application package: it has no 'applications' folder.");
  }
};

export const buildApplicationPackageSummary = (
  packageRoot: string,
): ApplicationPackageSummary => ({
  applicationCount: countDefinitionsInDir(path.join(path.resolve(packageRoot), "applications"), "application.json"),
});

export const buildLocalApplicationPackageId = (rootPath: string): string =>
  `application-local:${encodeURIComponent(path.resolve(rootPath))}`;

/** The package identity of a listing entry (`<publisher>/<application>`): the same for every version, so data survives an update. */
export const buildListingApplicationPackageId = (listingId: string): string =>
  `application-listing:${listingId}`;

/** The package identity of an application installed from a package file: one per application id. */
export const buildFileApplicationPackageId = (applicationId: string): string =>
  `application-file:${applicationId}`;
