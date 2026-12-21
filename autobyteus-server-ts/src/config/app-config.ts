import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import {
  listAbsolutePaths,
  listExistingAbsoluteDirectoryPaths,
  listExistingDirectoryPaths,
  normalizeOptionalConfigString,
  resolveConfiguredDirectoryPath,
} from "./config-value-parsers.js";
import {
  forbiddenGenericSettingNames,
  retiredLocationSettingNames,
  retiredSettingNames,
} from "./app-config-setting-policy.js";
import { migrateRetiredSpeechModelSelection } from "./migrations/retired-speech-model-selection.js";
import {
  ApplicationDatabaseLocation,
  toPrismaSqliteUrl,
} from "./application-database-location.js";
import { serverDatabasePath } from "./server-database-location.js";
import {
  removeEnvironmentAssignmentFromFile,
  replaceEnvironmentAssignmentFileDurably,
  updateEnvironmentAssignmentFile,
} from "./environment-assignment-file.js";

export class AppConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AppConfigError";
  }
}

const logger = {
  info: (...args: unknown[]) => console.info(...args),
  warn: (...args: unknown[]) => console.warn(...args),
  error: (...args: unknown[]) => console.error(...args),
  debug: (...args: unknown[]) => console.debug(...args),
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export type AppConfigOptions = { appDataDir?: string | null };
export type DurableAppConfigWriteResult = { persisted: true };

export class AppConfig {
  private isWindows: boolean;
  private appRootDir: string;
  private dataDir: string;
  private configFile: string | null = null;
  private configData: Record<string, string> = {};
  private operationalDatabaseLocation: ApplicationDatabaseLocation | null = null;
  private initialized = false;
  private baseUrl: string | null = null;

  constructor(options: AppConfigOptions = {}) {
    this.isWindows = process.platform === "win32";
    console.info(`Platform detection: Windows=${this.isWindows}`);

    this.appRootDir = this.getAppRootDirInternal();
    console.info(`App root directory: ${this.appRootDir}`);

    const configuredAppDataDir = normalizeOptionalConfigString(options.appDataDir);
    this.dataDir = configuredAppDataDir ? path.resolve(configuredAppDataDir) : this.appRootDir;
    console.info(`App data directory: ${this.dataDir}`);

  }

  initialize(): void {
    if (this.initialized) {
      return;
    }

    if (!this.configFile || !fs.existsSync(this.configFile)) {
      try {
        this.configFile = this.getConfigFilePath();
        console.info(`Config file path: ${this.configFile}`);
      } catch (error) {
        const message = `Configuration file not found: ${String(error)}`;
        console.error(`ERROR: ${message}`);
        throw new AppConfigError(message);
      }
    }

    const inheritedSpeechSelection = process.env.DEFAULT_SPEECH_GENERATION_MODEL;
    this.loadConfigData();
    migrateRetiredSpeechModelSelection(this.configFile!, this.configData, inheritedSpeechSelection);
    this.discardRetiredSettings();
    this.initializeBaseUrl();

    try {
      this.initSqlitePath();
    } catch (error) {
      const message = `Failed to initialize SQLite path: ${String(error)}`;
      console.error(`ERROR: ${message}`);
      throw new AppConfigError(message);
    }

    try {
      this.initMemoryPath();
    } catch (error) {
      const message = `Failed to initialize memory path: ${String(error)}`;
      console.error(`ERROR: ${message}`);
      throw new AppConfigError(message);
    }

    try {
      this.configureLogger();
    } catch (error) {
      const message = `Failed to configure logging: ${String(error)}`;
        console.error(`ERROR: ${message}`);
        throw new AppConfigError(message);
    }

    this.initialized = true;

    logger.info("=".repeat(60));
    logger.info(`SERVER PUBLIC URL: ${this.getBaseUrl()}`);
    logger.info(`APP ROOT DIRECTORY: ${this.getAppRootDir()}`);
    logger.info(`APP DATA DIRECTORY: ${this.getAppDataDir()}`);
    logger.info(`DB DIRECTORY: ${this.getDbDir()}`);
    logger.info(`LOGS DIRECTORY: ${this.getLogsDir()}`);
    logger.info(`DOWNLOAD DIRECTORY: ${this.getDownloadDir()}`);
    logger.info(`MEMORY DIRECTORY: ${this.getMemoryDir()}`);
    logger.info("=".repeat(60));
  }

  private loadConfigData(): void {
    try {
      this.loadEnvironmentInternal();
    } catch (error) {
      const message = `Failed to load environment variables: ${String(error)}`;
      console.error(`ERROR: ${message}`);
      throw new AppConfigError(message);
    }

    try {
      if (!this.configFile) {
        throw new Error("Config file path not set");
      }
      const contents = fs.readFileSync(this.configFile, "utf-8");
      this.configData = dotenv.parse(contents);
    } catch (error) {
      const message = `Failed to parse configuration file: ${String(error)}`;
      console.error(`ERROR: ${message}`);
      throw new AppConfigError(message);
    }
  }

  private getAppRootDirInternal(): string {
    const preferredCandidates = [
      path.resolve(__dirname, "..", ".."),
      path.resolve(__dirname, "..", "..", ".."),
    ];

    for (const candidate of preferredCandidates) {
      if (this.isValidAppRoot(candidate)) {
        return candidate;
      }
    }

    let current = __dirname;
    while (true) {
      if (this.isValidAppRoot(current)) {
        return current;
      }
      const parent = path.dirname(current);
      if (parent === current) {
        break;
      }
      current = parent;
    }

    return path.resolve(__dirname, "..", "..", "..");
  }

  private isValidAppRoot(candidate: string): boolean {
    const pkgPath = path.join(candidate, "package.json");
    const prismaPath = path.join(candidate, "prisma", "schema.prisma");
    const srcAppPath = path.join(candidate, "src", "app.ts");
    const distAppPath = path.join(candidate, "dist", "app.js");
    return (
      fs.existsSync(pkgPath) &&
      (fs.existsSync(prismaPath) || fs.existsSync(srcAppPath) || fs.existsSync(distAppPath))
    );
  }

  /**
   * The database is always the data folder's own (autobyteus-623 DEC-008): `<data dir>/db/<name>.db`, named by
   * `APP_ENV`. No `DATABASE_URL`, inherited or in the `.env`, is read; Prisma gets this location explicitly.
   */
  private initSqlitePath(): void {
    this.operationalDatabaseLocation = ApplicationDatabaseLocation.fromConfiguredFileUrl(
      toPrismaSqliteUrl(this.getSqlitePath()),
      this.getAppRootDir(),
    );
  }

  private getSqlitePath(): string {
    this.getDbDir(); // creates the folder
    return serverDatabasePath(this.dataDir, this.get("APP_ENV", "production"));
  }

  private configureLogger(): void {
    console.info("=== Starting logging configuration ===");
    const appRoot = this.getAppRootDir();
    const configPath = path.join(appRoot, "logging_config.ini");
    console.info(`Logging config file is ignored in Node.js: ${configPath}`);
    this.getLogsDir();
  }

  /** Publishes the data folder's memory location to the agent library this server hosts; an inherited value never wins. */
  private initMemoryPath(): void {
    this.setRuntimeValue("AUTOBYTEUS_MEMORY_DIR", this.getMemoryDir());
  }

  private loadEnvironmentInternal(): void {
    const envPath = this.getConfigFilePath();
    console.info(`Loading environment from: ${envPath}`);
    const result = dotenv.config({ path: envPath });
    if (result.error) {
      const message = `Failed to load environment variables from ${envPath}`;
      console.error(`ERROR: ${message}`);
      throw new Error(message);
    }
    process.env.LOG_LEVEL ??= "INFO";
    console.info("Environment variables loaded successfully");
  }

  private initializeBaseUrl(): void {
    const hostFromEnv = this.get("AUTOBYTEUS_SERVER_HOST");

    if (!hostFromEnv || !hostFromEnv.trim()) {
      const message =
        "CRITICAL: The 'AUTOBYTEUS_SERVER_HOST' environment variable is not set. " +
        "This variable is mandatory and must be provided by the environment that launches the server " +
        "(e.g., Docker Compose, Electron app, or a developer's .env file) to ensure correct " +
        "URL generation for clients. The server cannot start without it.";
      logger.error(message);
      throw new AppConfigError(message);
    }

    if (!hostFromEnv.includes("://")) {
      const message =
        `CRITICAL: The 'AUTOBYTEUS_SERVER_HOST' value '${hostFromEnv}' is invalid. ` +
        "It must be a full, absolute URL including the scheme (e.g., 'http://localhost:8000' " +
        "or 'http://host.docker.internal:8001').";
      logger.error(message);
      throw new AppConfigError(message);
    }

    this.baseUrl = hostFromEnv.trim().replace(/\/+$/, "");
    logger.info(`Server public base URL configured to: ${this.baseUrl}`);
  }

  getBaseUrl(): string {
    if (!this.initialized) {
      throw new AppConfigError("getBaseUrl() cannot be called before AppConfig is initialized.");
    }
    if (!this.baseUrl) {
      throw new AppConfigError("Base URL was not initialized. Check for configuration errors.");
    }
    return this.baseUrl;
  }

  getAppRootDir(): string {
    return this.appRootDir;
  }

  getAppDataDir(): string {
    return this.dataDir;
  }

  getOperationalDatabaseUrl(): string {
    return this.getOperationalDatabaseLocation().databaseUrl;
  }

  getOperationalDatabaseLocation(): ApplicationDatabaseLocation {
    if (!this.operationalDatabaseLocation) {
      throw new AppConfigError("The database location is not initialized: call initialize() first.");
    }
    return this.operationalDatabaseLocation;
  }

  getConfigFilePath(): string {
    const configPath = path.join(this.dataDir, ".env");
    if (!fs.existsSync(configPath)) {
      throw new Error(`Configuration file not found: ${configPath}`);
    }
    return configPath;
  }

  getDbDir(): string {
    const dbDir = path.join(this.dataDir, "db");
    fs.mkdirSync(dbDir, { recursive: true });
    return dbDir;
  }

  getLogsDir(): string {
    return this.ensureDataSubdirectory("logs");
  }

  getDownloadDir(): string {
    return this.ensureDataSubdirectory("download");
  }

  getMemoryDir(): string {
    return this.ensureDataSubdirectory("memory");
  }

  getSkillsDir(): string {
    return this.ensureDataSubdirectory("skills");
  }

  getTempWorkspaceDir(): string {
    const tempWorkspaceDir = resolveConfiguredDirectoryPath({
      configuredPath: this.get("AUTOBYTEUS_TEMP_WORKSPACE_DIR"),
      dataDir: this.dataDir,
      defaultLeaf: "temp_workspace",
    });
    try {
      fs.mkdirSync(tempWorkspaceDir, { recursive: true });
    } catch (error) {
      throw new AppConfigError(`Failed to create temp workspace directory: ${String(error)}`);
    }
    return tempWorkspaceDir;
  }

  getAgentsDir(): string {
    return this.ensureDataSubdirectory("agents");
  }

  getAgentTeamsDir(): string {
    return this.ensureDataSubdirectory("agent-teams");
  }

  getAgentOrgsDir(): string {
    return this.ensureDataSubdirectory("agent-orgs");
  }

  getAgentMdPath(agentId: string): string {
    return path.join(this.getAgentsDir(), agentId, "agent.md");
  }

  getAgentConfigPath(agentId: string): string {
    return path.join(this.getAgentsDir(), agentId, "agent-config.json");
  }

  getTeamMdPath(teamId: string): string {
    return path.join(this.getAgentTeamsDir(), teamId, "team.md");
  }

  getTeamConfigPath(teamId: string): string {
    return path.join(this.getAgentTeamsDir(), teamId, "team-config.json");
  }

  getOrgMdPath(orgId: string): string {
    return path.join(this.getAgentOrgsDir(), orgId, "org.md");
  }

  getOrgConfigPath(orgId: string): string {
    return path.join(this.getAgentOrgsDir(), orgId, "org-config.json");
  }

  getTeamLocalAgentsDir(teamId: string): string {
    return path.join(this.getAgentTeamsDir(), teamId, "agents");
  }

  getTeamLocalAgentMdPath(teamId: string, agentId: string): string {
    return path.join(this.getTeamLocalAgentsDir(teamId), agentId, "agent.md");
  }

  getTeamLocalAgentConfigPath(teamId: string, agentId: string): string {
    return path.join(this.getTeamLocalAgentsDir(teamId), agentId, "agent-config.json");
  }

  private ensureDataSubdirectory(name: string): string {
    const directory = path.join(this.dataDir, name);
    fs.mkdirSync(directory, { recursive: true });
    return directory;
  }

  getAdditionalSkillsDirs(): string[] {
    return listExistingDirectoryPaths({
      rawValue: this.get("AUTOBYTEUS_SKILLS_PATHS", ""),
      label: "Skill",
      onWarn: logger.warn,
    });
  }

  getAdditionalAgentPackageRoots(): string[] {
    return listExistingAbsoluteDirectoryPaths({
      rawValue: this.get("AUTOBYTEUS_AGENT_PACKAGE_ROOTS", ""),
      label: "Agent package root",
      onWarn: logger.warn,
    });
  }

  /** Every registered agent package root (absolute, de-duplicated), including roots whose folder is missing. */
  getRegisteredAgentPackageRoots(): string[] {
    return listAbsolutePaths({
      rawValue: this.get("AUTOBYTEUS_AGENT_PACKAGE_ROOTS", ""),
      label: "Agent package root",
      onWarn: logger.warn,
    });
  }

  getAdditionalApplicationPackageRoots(): string[] {
    return listExistingAbsoluteDirectoryPaths({
      rawValue: this.get("AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS", ""),
      label: "Application package root",
      onWarn: logger.warn,
    });
  }

  loadEnvironment(): boolean {
    console.info("loadEnvironment() is deprecated. Use initialize() instead.");
    try {
      this.loadEnvironmentInternal();
      return true;
    } catch (error) {
      console.error(`Failed to load environment: ${String(error)}`);
      return false;
    }
  }

  setCustomAppDataDir(customPath: string): void {
    if (this.initialized) {
      throw new AppConfigError("Cannot set custom app data directory after initialize() has been called.");
    }

    if (!fs.existsSync(customPath)) {
      throw new AppConfigError(`Data directory does not exist: ${customPath}`);
    }
    if (!fs.statSync(customPath).isDirectory()) {
      throw new AppConfigError(`Path is not a directory: ${customPath}`);
    }

    this.dataDir = customPath;
    const memoryDir = this.getMemoryDir();
    this.configData.AUTOBYTEUS_MEMORY_DIR = memoryDir;
    process.env.AUTOBYTEUS_MEMORY_DIR = memoryDir;
    console.info(`Custom app data directory set to: ${this.dataDir}`);

    try {
      this.configFile = this.getConfigFilePath();
      console.info(`Updated config file path to ${this.configFile}`);
    } catch (error) {
      console.info(`Config file not found in new data directory: ${String(error)}`);
      this.configFile = null;
    }
  }

  get(key: string, defaultValue?: string): string | undefined {
    return process.env[key] ?? this.configData[key] ?? defaultValue;
  }

  getConfigData(): Record<string, string> {
    return { ...this.configData };
  }

  set(key: string, value: string): void {
    this.assertGenericSettingAllowed(key, "written");
    this.configData[key] = value;
    process.env[key] = value;

    if (this.configFile) {
      try {
        updateEnvironmentAssignmentFile(this.configFile, key, value);
      } catch (error) {
        console.info(
          `Could not update config file ${this.configFile}: ${String(error)}. ` +
            "Changes will only be valid for the current session.",
        );
      }
    }
  }

  setDurably(key: string, value: string): DurableAppConfigWriteResult {
    this.assertGenericSettingAllowed(key, "written");
    if (!this.initialized || !this.configFile) {
      throw new AppConfigError(
        "Durable application configuration cannot be written before AppConfig is initialized.",
      );
    }

    try {
      replaceEnvironmentAssignmentFileDurably(this.configFile, key, value);
    } catch {
      throw new AppConfigError("Unable to durably update application configuration.");
    }

    this.configData[key] = value;
    process.env[key] = value;
    return { persisted: true };
  }

  /** For migrations: a failed file update must be retried, not silently applied to this process alone. */
  deleteDurably(key: string): void {
    this.assertGenericSettingAllowed(key, "removed");
    if (!this.initialized || !this.configFile) throw new AppConfigError("Application configuration is not initialized.");
    try {
      replaceEnvironmentAssignmentFileDurably(this.configFile, key, null);
    } catch {
      throw new AppConfigError("Unable to durably remove application configuration.");
    }
    delete this.configData[key];
    delete process.env[key];
  }

  delete(key: string): void {
    this.assertGenericSettingAllowed(key, "removed");
    delete this.configData[key];
    delete process.env[key];

    if (this.configFile) {
      try {
        removeEnvironmentAssignmentFromFile(this.configFile, key);
      } catch (error) {
        console.info(
          `Could not update config file ${this.configFile}: ${String(error)}. ` +
            "Changes will only be valid for the current session.",
        );
      }
    }
  }

  isInitialized(): boolean {
    return this.initialized;
  }

  private setRuntimeValue(key: string, value: string): void {
    this.configData[key] = value;
    process.env[key] = value;
  }

  private discardRetiredSettings(): void {
    for (const key of retiredSettingNames) {
      if (process.env[key] !== undefined || this.configData[key] !== undefined) this.delete(key);
    }
    // The data folder decides the server's state locations (autobyteus-623): their old lines leave the data folder's
    // `.env` only. A process value is neither read nor deleted (the in-process test setup binds Prisma with one).
    for (const key of retiredLocationSettingNames) {
      if (this.configData[key] === undefined) continue;
      delete this.configData[key];
      if (!this.configFile) continue;
      try {
        removeEnvironmentAssignmentFromFile(this.configFile, key);
      } catch (error) {
        console.info(`Could not remove retired setting ${key} from ${this.configFile}: ${String(error)}`);
      }
    }
  }

  private assertGenericSettingAllowed(key: string, operation: "written" | "removed"): void {
    if (operation === "written" && (retiredSettingNames.has(key) || retiredLocationSettingNames.has(key))) {
      throw new AppConfigError(`Server setting '${key}' has been retired and cannot be set.`);
    }
    if (forbiddenGenericSettingNames.has(key)) {
      throw new AppConfigError(
        `Sensitive values must be ${operation} through a subject-specific secret service.`,
      );
    }
  }
}
