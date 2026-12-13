import path from 'node:path';
import { packApplicationProject } from '../package/package-assembler.js';
import { buildListingEntry } from '../release/listing-entry.js';
import { packageFileName, readReleaseVersion, writePackageFile } from '../release/package-file-writer.js';
import { runProjectTypeCheck } from '../type-check/project-type-check.js';
import { parseCommandOptions, readStringFlag } from './command-options.js';

/**
 * Writes the package file to share (`dist/<app-id>-<version>.tar.gz`) and prints its listing entry. Publishes
 * nothing. Order: version, type check, pack without source maps, package file, entry.
 */
export const runReleaseCommand = async (args: string[]): Promise<void> => {
  const options = parseCommandOptions(args);
  const projectRoot = path.resolve(readStringFlag(options, 'project-root') ?? process.cwd());
  const version = await readReleaseVersion(projectRoot);
  await runProjectTypeCheck(projectRoot);
  const packed = await packApplicationProject({ projectRoot, sourceMaps: false });
  const fileName = packageFileName(path.basename(packed.applicationRoot), version);
  const written = await writePackageFile({
    packageRoot: packed.packageRoot,
    filePath: path.join(projectRoot, 'dist', fileName),
  });
  const { entry, notes } = await buildListingEntry({
    packageRoot: packed.packageRoot,
    version,
    fileName,
    sha256: written.sha256,
  });
  console.log(`Wrote ${path.relative(projectRoot, written.filePath)} (${Math.max(1, Math.round(written.bytes / 1024))} KB)`);
  console.log(`sha256 ${written.sha256}`);
  console.log('');
  console.log('Listing entry:');
  console.log(JSON.stringify(entry, null, 2));
  console.log('');
  for (const note of notes) console.log(note);
  console.log('Replace <publisher> and packageUrl, upload the file where packageUrl points (for example a GitHub release), then submit the entry to a listing.');
};
