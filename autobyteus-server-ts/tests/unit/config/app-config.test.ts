import fs from "node:fs";
import fsPromises from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppConfig, AppConfigError } from "../../../src/config/app-config.js";
import { toPrismaSqliteUrl } from "../../../src/config/application-database-location.js";

/** Whether this process may write a file whose mode forbids it (root, or a process with CAP_DAC_OVERRIDE, may). */
const writesIgnoreMode = (() => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "app-config-mode-probe-"));
  const file = path.join(folder, "probe");
  try {
    fs.writeFileSync(file, "");
    fs.chmodSync(file, 0o400);
    fs.writeFileSync(file, "written");
    return true;
  } catch {
    return false;
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
})();

/**
 * Where this process ignores the mode, stands in for the EACCES an ordinary user gets: writing `file` fails with it while the
 * returned spy is installed, and every other write is real. Elsewhere it returns null and the real chmod decides.
 */
const refuseWritesWhereModeIsIgnored = (file: string) => {
  if (!writesIgnoreMode) return null;
  const write = fs.writeFileSync;
  return vi.spyOn(fs, "writeFileSync").mockImplementation((target, data, options) => {
    if (target === file) {
      throw Object.assign(new Error(`EACCES: permission denied, open '${file}'`), { code: "EACCES", errno: -13, syscall: "open", path: file });
    }
    return write(target, data, options);
  });
};

const ENV_KEYS = [
  "AUTOBYTEUS_SERVER_HOST",
  "APP_ENV",
  "DB_TYPE",
  "DATABASE_URL",
  "AUTOBYTEUS_MEMORY_DIR",
  "AUTOBYTEUS_SKILLS_PATHS",
  "AUTOBYTEUS_AGENT_PACKAGE_ROOTS",
  "AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS",
  "AUTOBYTEUS_LOG_DIR",
  "AUTOBYTEUS_TEMP_WORKSPACE_DIR",
  "AUTOBYTEUS_STREAM_PARSER",
  "AUTOBYTEUS_STREAM_PARSER_SUFFIX",
  "ENABLE_SKILL_IMPROVEMENT",
  "AUTOBYTEUS_RETROSPECTIVE_SKILL_IMPROVER_AGENT_DEFINITION_ID",
  "ENABLE_SELF_EVOLUTION",
  "UNRELATED_SETTING",
  "LOG_LEVEL",
  "QWEN_BASE_URL",
  "TEST_KEY",
  "DEFAULT_SPEECH_GENERATION_MODEL",
];

const createTempConfigDir = async (envContents = ""): Promise<string> => {
  const dir = await fsPromises.mkdtemp(path.join(os.tmpdir(), "autobyteus-config-"));
  await fsPromises.writeFile(path.join(dir, ".env"), envContents, "utf-8");
  return dir;
};

describe("AppConfig", () => {
  const originalEnv: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const key of ENV_KEYS) {
      originalEnv[key] = process.env[key];
      delete process.env[key];
    }
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    for (const key of ENV_KEYS) {
      if (originalEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = originalEnv[key];
      }
    }
  });

  it("throws if AUTOBYTEUS_SERVER_HOST is missing", async () => {
    const configDir = await createTempConfigDir("APP_ENV=test\nDB_TYPE=sqlite\n");
    const config = new AppConfig();
    config.setCustomAppDataDir(configDir);

    expect(() => config.initialize()).toThrow(AppConfigError);

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("initializes base URL and sqlite db path when sqlite DB config is selected", async () => {
    const configDir = await createTempConfigDir(
      "AUTOBYTEUS_SERVER_HOST=http://localhost:8000/\nAPP_ENV=test\nDB_TYPE=sqlite\n",
    );
    const config = new AppConfig();
    config.setCustomAppDataDir(configDir);

    config.initialize();

    expect(config.getBaseUrl()).toBe("http://localhost:8000");
    const expectedDbPath = path.resolve(configDir, "db", "test.db");
    const expectedDatabaseUrl = toPrismaSqliteUrl(expectedDbPath);
    expect(config.getOperationalDatabaseUrl()).toBe(expectedDatabaseUrl);
    expect(config.getOperationalDatabaseLocation()).toEqual({
      databaseUrl: expectedDatabaseUrl,
      databasePath: expectedDbPath,
      rootKeyPath: `${expectedDbPath}.secret.key`,
    });
    expect(process.env.DATABASE_URL).toBeUndefined();
    expect(fs.existsSync(path.join(configDir, "logs"))).toBe(true);

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  // autobyteus-623 (REQ-002, DEC-008): the data folder is the one source of the server's database, memory and logs.
  it("ignores an inherited DATABASE_URL: the database is the data folder's own, and the process value is left alone", async () => {
    const configDir = await createTempConfigDir("AUTOBYTEUS_SERVER_HOST=http://localhost:8000/\nAPP_ENV=test\n");
    process.env.DATABASE_URL = "file:/tmp/made-up-elsewhere/production.db";
    const config = new AppConfig({ appDataDir: configDir });

    config.initialize();

    const expectedDbPath = path.resolve(configDir, "db", "test.db");
    expect(config.getOperationalDatabaseUrl()).toBe(toPrismaSqliteUrl(expectedDbPath));
    // A DATABASE_URL is not a setting: get() answers only what the environment or .env holds.
    expect(config.get("DATABASE_URL")).toBe("file:/tmp/made-up-elsewhere/production.db");
    expect(process.env.DATABASE_URL).toBe("file:/tmp/made-up-elsewhere/production.db");

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("retires DATABASE_URL, DB_TYPE and AUTOBYTEUS_LOG_DIR lines from the data folder's .env (file only; other bytes unchanged)", async () => {
    const before = [
      "# a comment the owner wrote",
      "AUTOBYTEUS_SERVER_HOST=http://localhost:8000/",
      "DATABASE_URL=postgresql://localhost/made-up",
      "APP_ENV=test",
      "DB_TYPE=mysql",
      "LOG_LEVEL=INFO",
      "AUTOBYTEUS_LOG_DIR=custom-logs",
      "UNRELATED_SETTING=keep me",
      "",
    ].join("\n");
    const configDir = await createTempConfigDir(before);
    process.env.DB_TYPE = "inherited-made-up";
    const config = new AppConfig({ appDataDir: configDir });

    config.initialize();

    expect(await fsPromises.readFile(path.join(configDir, ".env"), "utf-8")).toBe([
      "# a comment the owner wrote",
      "AUTOBYTEUS_SERVER_HOST=http://localhost:8000/",
      "APP_ENV=test",
      "LOG_LEVEL=INFO",
      "UNRELATED_SETTING=keep me",
      "",
    ].join("\n"));
    expect(config.getOperationalDatabaseUrl()).toBe(toPrismaSqliteUrl(path.resolve(configDir, "db", "test.db")));
    expect(config.getLogsDir()).toBe(path.join(configDir, "logs"));
    expect(fs.existsSync(path.join(configDir, "custom-logs"))).toBe(false);
    expect(process.env.DB_TYPE).toBe("inherited-made-up");
    expect(config.getConfigData()).not.toHaveProperty("DATABASE_URL");
    expect(config.getConfigData()).not.toHaveProperty("AUTOBYTEUS_LOG_DIR");

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it.each([
    ["development", "development.db"],
    ["test", "test.db"],
    ["production", "production.db"],
    ["staging", "production.db"],
  ])("names the database by APP_ENV=%s: %s", async (appEnv, fileName) => {
    const configDir = await createTempConfigDir(`AUTOBYTEUS_SERVER_HOST=http://localhost:8000/\nAPP_ENV=${appEnv}\n`);
    const config = new AppConfig({ appDataDir: configDir });

    config.initialize();

    expect(config.getOperationalDatabaseLocation().databasePath).toBe(path.resolve(configDir, "db", fileName));
    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("publishes the data folder's memory location, replacing an inherited AUTOBYTEUS_MEMORY_DIR", async () => {
    const configDir = await createTempConfigDir("AUTOBYTEUS_SERVER_HOST=http://localhost:8000/\nAPP_ENV=test\n");
    process.env.AUTOBYTEUS_MEMORY_DIR = "/tmp/made-up-elsewhere/memory";
    const config = new AppConfig({ appDataDir: configDir });

    config.initialize();

    expect(process.env.AUTOBYTEUS_MEMORY_DIR).toBe(path.join(configDir, "memory"));
    expect(config.getMemoryDir()).toBe(path.join(configDir, "memory"));
    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it.each(["DATABASE_URL", "DB_TYPE", "AUTOBYTEUS_LOG_DIR"])("refuses to set the retired location setting %s", async (key) => {
    const configDir = await createTempConfigDir("AUTOBYTEUS_SERVER_HOST=http://localhost:8000/\nAPP_ENV=test\n");
    const config = new AppConfig({ appDataDir: configDir });
    config.initialize();

    expect(() => config.set(key, "anything")).toThrow(/retired/);
    expect(await fsPromises.readFile(path.join(configDir, ".env"), "utf-8")).not.toContain(key);
    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("throws if getBaseUrl is called before initialize", () => {
    const config = new AppConfig();
    expect(() => config.getBaseUrl()).toThrow(AppConfigError);
  });

  it("sets custom app data dir when valid", async () => {
    const configDir = await createTempConfigDir("AUTOBYTEUS_SERVER_HOST=http://localhost:8000\n");
    const config = new AppConfig();

    config.setCustomAppDataDir(configDir);

    expect(config.getAppDataDir()).toBe(configDir);
    expect(config.getConfigFilePath()).toBe(path.join(configDir, ".env"));

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("accepts an initial app data dir in the constructor", async () => {
    const configDir = await createTempConfigDir("AUTOBYTEUS_SERVER_HOST=http://localhost:8000\n");
    const config = new AppConfig({ appDataDir: configDir });

    expect(config.getAppDataDir()).toBe(configDir);
    expect(config.getConfigFilePath()).toBe(path.join(configDir, ".env"));

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("clears stale AUTOBYTEUS_MEMORY_DIR when switching to a custom app data dir", async () => {
    const configDir = await createTempConfigDir("AUTOBYTEUS_SERVER_HOST=http://localhost:8000\n");
    process.env.AUTOBYTEUS_MEMORY_DIR = "/tmp/old-memory-root";
    const config = new AppConfig();

    config.setCustomAppDataDir(configDir);
    config.initialize();

    expect(config.getMemoryDir()).toBe(path.join(configDir, "memory"));
    expect(process.env.AUTOBYTEUS_MEMORY_DIR).toBe(path.join(configDir, "memory"));

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("throws when setting custom app data dir after initialize", async () => {
    const configDir = await createTempConfigDir("AUTOBYTEUS_SERVER_HOST=http://localhost:8000\n");
    const config = new AppConfig();
    config.setCustomAppDataDir(configDir);
    config.initialize();

    expect(() => config.setCustomAppDataDir(configDir)).toThrow(AppConfigError);

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("throws when setting custom app data dir for non-existent path", () => {
    const config = new AppConfig();
    expect(() => config.setCustomAppDataDir("/nonexistent/directory"))
      .toThrow(AppConfigError);
  });

  it("returns additional skills dirs that exist", async () => {
    const configDir = await createTempConfigDir("AUTOBYTEUS_SERVER_HOST=http://localhost:8000\n");
    const skillsDirA = path.join(configDir, "skills-a");
    const skillsDirB = path.join(configDir, "skills-b");
    await fsPromises.mkdir(skillsDirA, { recursive: true });
    await fsPromises.mkdir(skillsDirB, { recursive: true });

    process.env.AUTOBYTEUS_SKILLS_PATHS = `${skillsDirA},${skillsDirB},/nope`;
    const config = new AppConfig();

    const result = config.getAdditionalSkillsDirs();

    expect(result).toEqual([skillsDirA, skillsDirB]);

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("returns additional agent package roots that are absolute and exist", async () => {
    const configDir = await createTempConfigDir("AUTOBYTEUS_SERVER_HOST=http://localhost:8000\n");
    const sourceA = path.join(configDir, "source-a");
    const sourceB = path.join(configDir, "source-b");
    await fsPromises.mkdir(sourceA, { recursive: true });
    await fsPromises.mkdir(sourceB, { recursive: true });

    process.env.AUTOBYTEUS_AGENT_PACKAGE_ROOTS = `${sourceA},relative-source,${sourceB},/nope,${sourceA}`;
    const config = new AppConfig();

    expect(config.getAdditionalAgentPackageRoots()).toEqual([sourceA, sourceB]);

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("returns every registered agent package root, including missing ones, absolute and deduplicated", async () => {
    const configDir = await createTempConfigDir("AUTOBYTEUS_SERVER_HOST=http://localhost:8000\n");
    const sourceA = path.join(configDir, "source-a");
    const missing = path.join(configDir, "moved-away");
    await fsPromises.mkdir(sourceA, { recursive: true });

    process.env.AUTOBYTEUS_AGENT_PACKAGE_ROOTS = `${sourceA},relative-source,${missing},${sourceA}`;
    const config = new AppConfig();

    expect(config.getRegisteredAgentPackageRoots()).toEqual([sourceA, missing]);
    expect(config.getAdditionalAgentPackageRoots()).toEqual([sourceA]);

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("returns additional application package roots that are absolute, existing, and deduplicated", async () => {
    const configDir = await createTempConfigDir("AUTOBYTEUS_SERVER_HOST=http://localhost:8000\n");
    const packageRootA = path.join(configDir, "application-root-a");
    const packageRootB = path.join(configDir, "application-root-b");
    await fsPromises.mkdir(packageRootA, { recursive: true });
    await fsPromises.mkdir(packageRootB, { recursive: true });

    process.env.AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS = [
      packageRootA,
      "relative-root",
      packageRootB,
      "/nope",
      packageRootA,
    ].join(",");
    const config = new AppConfig();

    expect(config.getAdditionalApplicationPackageRoots()).toEqual([packageRootA, packageRootB]);

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("exposes md-centric agent/team path helpers", async () => {
    const configDir = await createTempConfigDir("AUTOBYTEUS_SERVER_HOST=http://localhost:8000\n");
    const config = new AppConfig();
    config.setCustomAppDataDir(configDir);
    config.initialize();

    expect(config.getAgentMdPath("agent-x")).toBe(path.join(configDir, "agents", "agent-x", "agent.md"));
    expect(config.getAgentConfigPath("agent-x")).toBe(
      path.join(configDir, "agents", "agent-x", "agent-config.json"),
    );
    expect(config.getTeamMdPath("team-x")).toBe(path.join(configDir, "agent-teams", "team-x", "team.md"));
    expect(config.getTeamConfigPath("team-x")).toBe(
      path.join(configDir, "agent-teams", "team-x", "team-config.json"),
    );
    expect(config.getTeamLocalAgentMdPath("team-x", "agent-y")).toBe(
      path.join(configDir, "agent-teams", "team-x", "agents", "agent-y", "agent.md"),
    );
    expect(config.getTeamLocalAgentConfigPath("team-x", "agent-y")).toBe(
      path.join(configDir, "agent-teams", "team-x", "agents", "agent-y", "agent-config.json"),
    );

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("sets and gets config values and updates the env file", async () => {
    const configDir = await createTempConfigDir("AUTOBYTEUS_SERVER_HOST=http://localhost:8000\n");
    const config = new AppConfig();
    config.setCustomAppDataDir(configDir);

    config.set("TEST_KEY", "VALUE");

    const contents = await fsPromises.readFile(path.join(configDir, ".env"), "utf-8");
    expect(contents).toContain("TEST_KEY=VALUE");
    expect(config.get("TEST_KEY")).toBe("VALUE");
    expect(process.env.TEST_KEY).toBe("VALUE");

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("discards the exact retired stream-parser key while preserving unrelated settings", async () => {
    const configDir = await createTempConfigDir([
      "AUTOBYTEUS_SERVER_HOST=http://localhost:8000",
      "AUTOBYTEUS_STREAM_PARSER=xml",
      "AUTOBYTEUS_STREAM_PARSER_SUFFIX=still-current",
      "UNRELATED_SETTING=preserved",
      "",
    ].join("\n"));
    process.env.AUTOBYTEUS_STREAM_PARSER = "sentinel";
    const config = new AppConfig({ appDataDir: configDir });

    config.initialize();
    config.initialize();

    const contents = await fsPromises.readFile(path.join(configDir, ".env"), "utf-8");
    expect(config.get("AUTOBYTEUS_STREAM_PARSER")).toBeUndefined();
    expect(process.env.AUTOBYTEUS_STREAM_PARSER).toBeUndefined();
    expect(contents).not.toMatch(/^AUTOBYTEUS_STREAM_PARSER=/m);
    expect(config.get("AUTOBYTEUS_STREAM_PARSER_SUFFIX")).toBe("still-current");
    expect(config.get("UNRELATED_SETTING")).toBe("preserved");
    expect(contents).toContain("AUTOBYTEUS_STREAM_PARSER_SUFFIX=still-current");
    expect(contents).toContain("UNRELATED_SETTING=preserved");

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("discards the removed Skill Improvement settings and leaves every other line byte-identical (F-7)", async () => {
    const kept = [
      "# server",
      "AUTOBYTEUS_SERVER_HOST=http://localhost:8000",
      "ENABLE_REMOTE_COLLABORATION=true",
      "UNRELATED_SETTING=preserved value",
      "ENABLE_SKILL_IMPROVEMENT_NOTES=a different key",
    ];
    const configDir = await createTempConfigDir([
      kept[0], kept[1],
      "ENABLE_SKILL_IMPROVEMENT=true",
      kept[2],
      "AUTOBYTEUS_RETROSPECTIVE_SKILL_IMPROVER_AGENT_DEFINITION_ID=autobyteus-retrospective-skill-improver",
      kept[3],
      "ENABLE_SELF_EVOLUTION=false",
      kept[4],
      "",
    ].join("\n"));
    const config = new AppConfig({ appDataDir: configDir });

    config.initialize();

    const contents = await fsPromises.readFile(path.join(configDir, ".env"), "utf-8");
    expect(contents).toBe(`${kept.join("\n")}\n`);
    for (const key of ["ENABLE_SKILL_IMPROVEMENT", "AUTOBYTEUS_RETROSPECTIVE_SKILL_IMPROVER_AGENT_DEFINITION_ID", "ENABLE_SELF_EVOLUTION"]) {
      expect(config.get(key)).toBeUndefined();
      expect(process.env[key]).toBeUndefined();
      expect(() => config.set(key, "true")).toThrow(`Server setting '${key}' has been retired and cannot be set.`);
    }
    expect(config.get("ENABLE_SKILL_IMPROVEMENT_NOTES")).toBe("a different key");

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it.each(["true", "false"])(
    "discards the removed Applications switch (ENABLE_APPLICATIONS=%s) and refuses to write it (autobyteus-774 AC-008)",
    async (stored) => {
      const kept = ["AUTOBYTEUS_SERVER_HOST=http://localhost:8000", "AUTOBYTEUS_SHOW_APPLICATION_RUNS=true"];
      const configDir = await createTempConfigDir([kept[0], `ENABLE_APPLICATIONS=${stored}`, kept[1], ""].join("\n"));
      const config = new AppConfig({ appDataDir: configDir });

      config.initialize();

      expect(await fsPromises.readFile(path.join(configDir, ".env"), "utf-8")).toBe(`${kept.join("\n")}\n`);
      expect(config.get("ENABLE_APPLICATIONS")).toBeUndefined();
      expect(process.env.ENABLE_APPLICATIONS).toBeUndefined();
      expect(config.get("AUTOBYTEUS_SHOW_APPLICATION_RUNS")).toBe("true");
      expect(() => config.set("ENABLE_APPLICATIONS", "true"))
        .toThrow("Server setting 'ENABLE_APPLICATIONS' has been retired and cannot be set.");

      await fsPromises.rm(configDir, { recursive: true, force: true });
    },
  );

  it("rejects the exact retired key through normal and durable writes", async () => {
    const configDir = await createTempConfigDir("AUTOBYTEUS_SERVER_HOST=http://localhost:8000\n");
    const config = new AppConfig({ appDataDir: configDir });

    expect(() => config.set("AUTOBYTEUS_STREAM_PARSER", "api_tool_call"))
      .toThrow("Server setting 'AUTOBYTEUS_STREAM_PARSER' has been retired and cannot be set.");
    expect(() => config.setDurably("AUTOBYTEUS_STREAM_PARSER", "api_tool_call"))
      .toThrow("Server setting 'AUTOBYTEUS_STREAM_PARSER' has been retired and cannot be set.");
    expect(config.get("AUTOBYTEUS_STREAM_PARSER")).toBeUndefined();
    expect(process.env.AUTOBYTEUS_STREAM_PARSER).toBeUndefined();

    config.set("AUTOBYTEUS_STREAM_PARSER_SUFFIX", "still-current");
    expect(config.get("AUTOBYTEUS_STREAM_PARSER_SUFFIX")).toBe("still-current");
    expect(process.env.AUTOBYTEUS_STREAM_PARSER_SUFFIX).toBe("still-current");

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("keeps the retired key inert in-session when its persisted file is read-only", async () => {
    if (process.platform === "win32") return;
    const configDir = await createTempConfigDir([
      "AUTOBYTEUS_SERVER_HOST=http://localhost:8000",
      "AUTOBYTEUS_STREAM_PARSER=json",
      "UNRELATED_SETTING=preserved",
      "",
    ].join("\n"));
    const envPath = path.join(configDir, ".env");
    await fsPromises.chmod(envPath, 0o400);
    const readOnly = refuseWritesWhereModeIsIgnored(envPath);
    const config = new AppConfig({ appDataDir: configDir });

    config.initialize();
    readOnly?.mockRestore();

    expect(config.get("AUTOBYTEUS_STREAM_PARSER")).toBeUndefined();
    expect(process.env.AUTOBYTEUS_STREAM_PARSER).toBeUndefined();
    expect(config.get("UNRELATED_SETTING")).toBe("preserved");
    expect(await fsPromises.readFile(envPath, "utf-8")).toContain("AUTOBYTEUS_STREAM_PARSER=json");

    await fsPromises.chmod(envPath, 0o600);
    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("durably replaces the env file before publishing runtime state", async () => {
    const configDir = await createTempConfigDir(
      "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\r\nQWEN_BASE_URL=https://old.example/v1\r\n",
    );
    const configFile = path.join(configDir, ".env");
    await fsPromises.chmod(configFile, 0o640);
    const config = new AppConfig({ appDataDir: configDir });
    config.initialize();

    expect(config.setDurably("QWEN_BASE_URL", "https://new.example/v1"))
      .toEqual({ persisted: true });

    expect(await fsPromises.readFile(configFile, "utf-8")).toBe(
      "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\r\nQWEN_BASE_URL=https://new.example/v1\r\n",
    );
    expect((await fsPromises.stat(configFile)).mode & 0o777).toBe(0o640);
    expect(config.get("QWEN_BASE_URL")).toBe("https://new.example/v1");
    expect(process.env.QWEN_BASE_URL).toBe("https://new.example/v1");
    expect((await fsPromises.readdir(configDir)).filter((name) => name.endsWith(".tmp")))
      .toEqual([]);

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("preserves the exact env file mode under a restrictive process umask", async () => {
    if (process.platform === "win32") return;
    const configDir = await createTempConfigDir(
      "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nQWEN_BASE_URL=https://old.example/v1\n",
    );
    const configFile = path.join(configDir, ".env");
    await fsPromises.chmod(configFile, 0o660);
    const config = new AppConfig({ appDataDir: configDir });
    config.initialize();
    const previousUmask = process.umask(0o077);

    try {
      expect(config.setDurably("QWEN_BASE_URL", "https://new.example/v1"))
        .toEqual({ persisted: true });
      expect((await fsPromises.stat(configFile)).mode & 0o777).toBe(0o660);
    } finally {
      process.umask(previousUmask);
      await fsPromises.rm(configDir, { recursive: true, force: true });
    }
  });

  it("keeps file and runtime state unchanged when durable replacement fails before commit", async () => {
    const original = [
      "AUTOBYTEUS_SERVER_HOST=http://localhost:8000",
      "QWEN_BASE_URL=https://old.example/v1",
      "",
    ].join("\n");
    const configDir = await createTempConfigDir(original);
    const configFile = path.join(configDir, ".env");
    const config = new AppConfig({ appDataDir: configDir });
    config.initialize();
    const rename = vi.spyOn(fs, "renameSync").mockImplementationOnce(() => {
      throw new Error("synthetic rename failure");
    });

    expect(() => config.setDurably("QWEN_BASE_URL", "https://new.example/v1"))
      .toThrow(AppConfigError);

    expect(rename).toHaveBeenCalledOnce();
    expect(await fsPromises.readFile(configFile, "utf-8")).toBe(original);
    expect(config.get("QWEN_BASE_URL")).toBe("https://old.example/v1");
    expect(process.env.QWEN_BASE_URL).toBe("https://old.example/v1");
    expect((await fsPromises.readdir(configDir)).filter((name) => name.endsWith(".tmp")))
      .toEqual([]);

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("keeps a setting on a failed durable removal and removes it on retry", async () => {
    const original = "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nQWEN_BASE_URL=https://old.example/v1\n";
    const dir = await createTempConfigDir(original);
    const file = path.join(dir, ".env");
    const config = new AppConfig({ appDataDir: dir });
    config.initialize();
    const rename = vi.spyOn(fs, "renameSync").mockImplementationOnce(() => { throw new Error("synthetic failure"); });
    try {
      expect(() => config.deleteDurably("QWEN_BASE_URL")).toThrow(AppConfigError);
      expect(config.get("QWEN_BASE_URL")).toBe("https://old.example/v1");
      expect(await fsPromises.readFile(file, "utf-8")).toBe(original);
      config.deleteDurably("QWEN_BASE_URL");
      expect(config.get("QWEN_BASE_URL")).toBeUndefined();
      expect(await fsPromises.readFile(file, "utf-8")).toBe("AUTOBYTEUS_SERVER_HOST=http://localhost:8000\n");
    } finally {
      rename.mockRestore();
      await fsPromises.rm(dir, { recursive: true, force: true });
    }
  });

  it("requires initialization and retains the sensitive-setting guard for durable writes", async () => {
    const configDir = await createTempConfigDir("AUTOBYTEUS_SERVER_HOST=http://localhost:8000\n");
    const config = new AppConfig({ appDataDir: configDir });

    expect(() => config.setDurably("QWEN_BASE_URL", "https://new.example/v1"))
      .toThrow("before AppConfig is initialized");
    config.initialize();
    expect(() => config.setDurably("QWEN_API_KEY", "must-not-persist"))
      .toThrow("Sensitive values must be written");

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("creates temp workspace directory under the app data dir by default", async () => {
    const configDir = await createTempConfigDir("AUTOBYTEUS_SERVER_HOST=http://localhost:8000\n");
    const config = new AppConfig();
    config.setCustomAppDataDir(configDir);

    const tempDir = config.getTempWorkspaceDir();

    expect(tempDir).toBe(path.join(configDir, "temp_workspace"));
    expect(fs.existsSync(tempDir)).toBe(true);

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("resolves AUTOBYTEUS_TEMP_WORKSPACE_DIR relative to app data dir", async () => {
    const configDir = await createTempConfigDir("AUTOBYTEUS_SERVER_HOST=http://localhost:8000\n");
    process.env.AUTOBYTEUS_TEMP_WORKSPACE_DIR = "isolated-temp-workspace";
    const config = new AppConfig();
    config.setCustomAppDataDir(configDir);

    const tempDir = config.getTempWorkspaceDir();

    expect(tempDir).toBe(path.resolve(configDir, "isolated-temp-workspace"));
    expect(fs.existsSync(tempDir)).toBe(true);

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });

  it("loadEnvironment returns false when .env is missing", async () => {
    const configDir = await fsPromises.mkdtemp(path.join(os.tmpdir(), "autobyteus-config-empty-"));
    const config = new AppConfig();
    config.setCustomAppDataDir(configDir);

    const result = config.loadEnvironment();

    expect(result).toBe(false);

    await fsPromises.rm(configDir, { recursive: true, force: true });
  });
});


describe("saved retired speech selection migration", () => {
  const key = "DEFAULT_SPEECH_GENERATION_MODEL";
  const previous = process.env[key];
  afterEach(() => {
    if (previous === undefined) delete process.env[key];
    else process.env[key] = previous;
  });

  const envAt = async (selection?: string) => {
    const dir = await fsPromises.mkdtemp(path.join(os.tmpdir(), "speech-setting-"));
    const file = path.join(dir, ".env");
    const lines = ["AUTOBYTEUS_SERVER_HOST=http://localhost:8000", "UNRELATED_SETTING=keep-me"];
    if (selection !== undefined) lines.push(`${key}=${selection}`);
    await fsPromises.writeFile(file, `${lines.join("\n")}\n`, { mode: 0o600 });
    return { dir, file };
  };

  it.each([
    "gemini-3.1-flash-tts-preview",
    "gemini-2.5-flash-tts",
    "gemini-2.5-pro-tts",
  ])("migrates %s before runtime and preserves unrelated bytes and mode", async (retired) => {
    delete process.env[key];
    const { dir, file } = await envAt(retired);
    try {
      const config = new AppConfig({ appDataDir: dir });
      config.initialize();
      expect(config.get(key)).toBe("gemini-3.8-flash-tts");
      expect(process.env[key]).toBe("gemini-3.8-flash-tts");
      expect(await fsPromises.readFile(file, "utf-8")).toBe(
        `AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nUNRELATED_SETTING=keep-me\n${key}=gemini-3.8-flash-tts\n`,
      );
      expect((await fsPromises.stat(file)).mode & 0o777).toBe(0o600);
      config.initialize();
      expect(await fsPromises.readFile(file, "utf-8")).not.toContain(retired);
    } finally { await fsPromises.rm(dir, { recursive: true, force: true }); }
  });

  it.each([undefined, "", "gemini-3.8-flash-lite-tts", "gpt-4o-mini-tts", "unknown-model"])(
    "does not rewrite non-retired selection %s", async (selection) => {
      delete process.env[key];
      const { dir, file } = await envAt(selection);
      try {
        const before = await fsPromises.readFile(file, "utf-8");
        new AppConfig({ appDataDir: dir }).initialize();
        expect(await fsPromises.readFile(file, "utf-8")).toBe(before);
      } finally { await fsPromises.rm(dir, { recursive: true, force: true }); }
    }
  );

  it("migrates the file but preserves an inherited current override", async () => {
    process.env[key] = "gpt-4o-mini-tts";
    const { dir, file } = await envAt("gemini-2.5-flash-tts");
    try {
      const config = new AppConfig({ appDataDir: dir });
      config.initialize();
      expect(config.get(key)).toBe("gpt-4o-mini-tts");
      expect(config.getConfigData()[key]).toBe("gemini-3.8-flash-tts");
      expect(await fsPromises.readFile(file, "utf-8")).toContain(`${key}=gemini-3.8-flash-tts`);
    } finally { await fsPromises.rm(dir, { recursive: true, force: true }); }
  });

  it("rejects an inherited retired override without rewriting the file", async () => {
    process.env[key] = "gemini-2.5-pro-tts";
    const { dir, file } = await envAt("gemini-2.5-flash-tts");
    try {
      const before = await fsPromises.readFile(file, "utf-8");
      expect(() => new AppConfig({ appDataDir: dir }).initialize()).toThrow(/external configuration/);
      expect(await fsPromises.readFile(file, "utf-8")).toBe(before);
    } finally { await fsPromises.rm(dir, { recursive: true, force: true }); }
  });
});
