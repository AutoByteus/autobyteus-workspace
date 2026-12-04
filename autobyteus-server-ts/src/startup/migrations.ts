import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const logger = {
  info: (...args: unknown[]) => console.info(...args),
  warn: (...args: unknown[]) => console.warn(...args),
  error: (...args: unknown[]) => console.error(...args),
};

function getPnpmCommand(): string {
  return process.platform === "win32" ? "pnpm.cmd" : "pnpm";
}

function getPrismaCommand(appRoot: string): { command: string; argsPrefix: string[] } {
  const localPrismaJs = path.join(appRoot, "node_modules", "prisma", "build", "index.js");
  if (fs.existsSync(localPrismaJs)) {
    // Prefer running the JS entrypoint directly via current Node runtime.
    // This avoids Windows `.cmd` invocation edge cases in packaged Electron apps.
    return { command: process.execPath, argsPrefix: [localPrismaJs] };
  }

  const prismaBin = process.platform === "win32" ? "prisma.cmd" : "prisma";
  const localPrisma = path.join(appRoot, "node_modules", ".bin", prismaBin);
  if (fs.existsSync(localPrisma)) {
    return { command: localPrisma, argsPrefix: [] };
  }
  return { command: getPnpmCommand(), argsPrefix: ["exec", "prisma"] };
}

const BASELINE_MIGRATION = "20260203074245_init";

export type PrismaEngineSource = "existing-env" | "bundled" | "cache";

export interface PrismaEnginePair {
  queryEngineLibrary: string;
  schemaEngineBinary: string;
  source: PrismaEngineSource;
  sourcePath: string;
}

function isReadableFile(filePath: string): boolean {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function getRuntimeQueryEngineSuffix(): string {
  if (process.platform === "win32") return ".dll.node";
  if (process.platform === "darwin") return ".dylib.node";
  return ".so.node";
}

function getRuntimeSchemaEngineExtension(): string {
  return process.platform === "win32" ? ".exe" : "";
}

export function getPrismaRuntimeTargetPreference(
  runtimePlatform: NodeJS.Platform = process.platform,
  runtimeArch: NodeJS.Architecture = process.arch,
): string[] {
  if (runtimePlatform === "win32") {
    return ["windows"];
  }
  if (runtimePlatform === "darwin") {
    if (runtimeArch === "arm64") {
      return ["darwin-arm64", "darwin"];
    }
    return ["darwin", "darwin-arm64"];
  }
  if (runtimePlatform === "linux") {
    if (runtimeArch === "arm64") {
      return ["linux-arm64-openssl-3.0.x", "linux-arm64-openssl-1.1.x"];
    }
    if (runtimeArch === "x64") {
      return ["debian-openssl-3.0.x", "debian-openssl-1.1.x", "linux-musl"];
    }
  }
  return [];
}

function resolveInstalledPrismaEngineMetadata(
  appRoot: string,
): { engineDir: string; engineRevision: string } | null {
  try {
    // Follow the same local CLI as getPrismaCommand, not an unrelated store entry.
    const cliPath = fs.realpathSync(path.join(appRoot, "node_modules", "prisma", "build", "index.js"));
    const engineManifest = fs.realpathSync(createRequire(cliPath).resolve("@prisma/engines/package.json"));
    const versionManifest = createRequire(engineManifest).resolve("@prisma/engines-version/package.json");
    const metadata = JSON.parse(fs.readFileSync(versionManifest, "utf8"));
    const engineRevision: unknown = metadata?.prisma?.enginesVersion;
    if (typeof engineRevision !== "string" || !/^[a-f0-9]{40}$/i.test(engineRevision)) return null;
    return { engineDir: path.dirname(engineManifest), engineRevision };
  } catch {
    // Unknown CLI identity must not cause a guess at another package/cache version.
    // Leave the normal CLI's own resolution and error handling in charge.
    return null;
  }
}

function resolveBundledPrismaEnginePair(engineDir: string): PrismaEnginePair | null {
  const querySuffix = getRuntimeQueryEngineSuffix();
  const schemaExtension = getRuntimeSchemaEngineExtension();

  let entries: string[];
  try {
    entries = fs.readdirSync(engineDir);
  } catch {
    return null;
  }

  const sortedEntries = entries.sort((a, b) => a.localeCompare(b));
  for (const targetToken of getPrismaRuntimeTargetPreference()) {
    const queryCandidateName = sortedEntries.find(
      (name) => name.startsWith("libquery_engine-") &&
        name.endsWith(querySuffix) &&
        name.includes(targetToken),
    );
    const schemaCandidateName = sortedEntries.find((name) => {
      if (!name.startsWith("schema-engine-") || !name.includes(targetToken)) return false;
      if (name.endsWith(".sha256")) return false;
      return schemaExtension.length === 0 ? !name.endsWith(".exe") : name.endsWith(schemaExtension);
    });

    if (!queryCandidateName || !schemaCandidateName) continue;

    const queryEngineLibrary = path.join(engineDir, queryCandidateName);
    const schemaEngineBinary = path.join(engineDir, schemaCandidateName);
    if (!isReadableFile(queryEngineLibrary) || !isReadableFile(schemaEngineBinary)) continue;

    return {
      queryEngineLibrary,
      schemaEngineBinary,
      source: "bundled",
      sourcePath: engineDir,
    };
  }

  return null;
}

function resolveCachedPrismaEnginePair(cacheRoot: string, engineRevision: string): PrismaEnginePair | null {
  const versionDir = path.join(cacheRoot, engineRevision);
  let targetEntries: fs.Dirent[];
  try {
    targetEntries = fs.readdirSync(versionDir, { withFileTypes: true });
  } catch {
    return null;
  }

  const sortedTargets = targetEntries.filter((entry) => entry.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const targetToken of getPrismaRuntimeTargetPreference()) {
    for (const targetEntry of sortedTargets) {
      if (!targetEntry.name.includes(targetToken)) continue;
      const sourcePath = path.join(versionDir, targetEntry.name);
      const queryEngineLibrary = path.join(sourcePath, "libquery-engine");
      const schemaEngineBinary = path.join(sourcePath, "schema-engine");
      if (!isReadableFile(queryEngineLibrary) || !isReadableFile(schemaEngineBinary)) continue;
      return { queryEngineLibrary, schemaEngineBinary, source: "cache", sourcePath };
    }
  }

  return null;
}

export function resolvePrismaEnginePair(
  appRoot: string,
  baseEnv: NodeJS.ProcessEnv = process.env,
  cacheRoot: string = path.join(os.homedir(), ".cache", "prisma", "master"),
): PrismaEnginePair | null {
  if (baseEnv.PRISMA_QUERY_ENGINE_LIBRARY && baseEnv.PRISMA_SCHEMA_ENGINE_BINARY) {
    return {
      queryEngineLibrary: baseEnv.PRISMA_QUERY_ENGINE_LIBRARY,
      schemaEngineBinary: baseEnv.PRISMA_SCHEMA_ENGINE_BINARY,
      source: "existing-env",
      sourcePath: "process.env",
    };
  }

  const installed = resolveInstalledPrismaEngineMetadata(appRoot);
  if (!installed) return null;

  const bundled = resolveBundledPrismaEnginePair(installed.engineDir);
  if (bundled) {
    return bundled;
  }

  return resolveCachedPrismaEnginePair(cacheRoot, installed.engineRevision);
}

export function buildPrismaCommandEnv(
  input: {
    appRoot: string;
    databaseUrl: string;
    baseEnv?: NodeJS.ProcessEnv;
    cacheRoot?: string;
  },
): NodeJS.ProcessEnv {
  const baseEnv = input.baseEnv ?? process.env;
  const cacheRoot = input.cacheRoot ?? path.join(os.homedir(), ".cache", "prisma", "master");
  const pair = resolvePrismaEnginePair(input.appRoot, baseEnv, cacheRoot);
  return pair
    ? {
        ...baseEnv,
        DATABASE_URL: input.databaseUrl,
        PRISMA_QUERY_ENGINE_LIBRARY: pair.queryEngineLibrary,
        PRISMA_SCHEMA_ENGINE_BINARY: pair.schemaEngineBinary,
      }
    : { ...baseEnv, DATABASE_URL: input.databaseUrl };
}

/**
 * Where the Prisma CLI writes: `inherit` (this process's stdout and stderr), or `stderr` (both to this process's stderr),
 * for a command whose stdout carries only its own lines.
 */
export type MigrationOutput = "inherit" | "stderr";

function runPrismaCommand(
  appRoot: string,
  databaseUrl: string,
  args: string[],
  output: MigrationOutput = "inherit",
): void {
  const { command, argsPrefix } = getPrismaCommand(appRoot);
  const enginePair = resolvePrismaEnginePair(appRoot, process.env);
  const prismaEnv = buildPrismaCommandEnv({ appRoot, databaseUrl });
  if (enginePair) {
    logger.info(
      `Using Prisma engine overrides from ${enginePair.source}: ${enginePair.sourcePath} ` +
        `(query=${path.basename(enginePair.queryEngineLibrary)}, schema=${path.basename(enginePair.schemaEngineBinary)})`,
    );
  } else {
    logger.warn("Unable to resolve Prisma engine override paths; Prisma CLI will use default engine resolution.");
  }
  execFileSync(command, [...argsPrefix, ...args], {
    cwd: appRoot,
    stdio: output === "stderr" ? ["inherit", 2, "inherit"] : "inherit",
    env: prismaEnv,
  });
}

export function runMigrations(input: {
  appRoot: string;
  databaseUrl: string;
  output?: MigrationOutput;
}): void {
  const appRoot = input.appRoot;
  const output = input.output ?? "inherit";
  const schemaPath = path.join(appRoot, "prisma", "schema.prisma");

  if (!fs.existsSync(schemaPath)) {
    logger.warn("Prisma schema not found; skipping migrations.");
    return;
  }

  try {
    logger.info("Running Prisma migrations...");
    runPrismaCommand(appRoot, input.databaseUrl, ["migrate", "deploy", "--schema", schemaPath], output);
    logger.info("Database migrations completed successfully.");
  } catch (error) {
    const message = String(error);
    if (message.includes("P3005")) {
      logger.warn(
        "Prisma reported a non-empty schema without migration history. " +
          `Marking baseline migration ${BASELINE_MIGRATION} as applied.`,
      );
      runPrismaCommand(appRoot, input.databaseUrl, [
        "migrate",
        "resolve",
        "--applied",
        BASELINE_MIGRATION,
        "--schema",
        schemaPath,
      ], output);
      runPrismaCommand(appRoot, input.databaseUrl, ["migrate", "deploy", "--schema", schemaPath], output);
      logger.info("Baseline migration resolved; database migrations completed.");
      return;
    }
    logger.error(`Error running database migrations: ${message}`);
    throw error;
  }
}
