import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, type ChildProcess } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { builtServerLaunchEnvironment } from "../helpers/built-server-launch-credential.js";

// autobyteus-623 REQ-002 (AC-002, AC-003): a built server's data folder is the one source of its state locations.
// Started with a clean environment that names a database, a memory root and a log folder elsewhere (as a shell of the
// AutoByteus app would), and with a data-folder `.env` holding the retired location lines, it opens and migrates
// `<data dir>/db/production.db`, writes memory and logs under the data folder, touches nothing elsewhere, and leaves
// the `.env` without the retired lines. Every path is under a temp folder.
// Prerequisite: pnpm -C autobyteus-server-ts build (current dist).
let root = "";
let child: ChildProcess | null = null;

const listFiles = (folder: string): string[] => fs.existsSync(folder)
  ? fs.readdirSync(folder, { recursive: true }).map(String)
  : [];

afterEach(async () => {
  if (child && child.exitCode === null && child.signalCode === null) {
    const exited = new Promise<void>((resolve) => child!.once("exit", () => resolve()));
    child.kill("SIGTERM");
    const force = setTimeout(() => child?.kill("SIGKILL"), 8_000);
    try { await exited; } finally { clearTimeout(force); }
  }
  child = null;
  if (root) fs.rmSync(root, { recursive: true, force: true });
});

describe("a built server's state locations come only from its data folder", () => {
  it("ignores DATABASE_URL, AUTOBYTEUS_MEMORY_DIR and AUTOBYTEUS_LOG_DIR from its environment and its .env", async () => {
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "data-folder-locations-")));
    const dataDir = path.join(root, "x");
    const elsewhere = path.join(root, "elsewhere");
    fs.mkdirSync(dataDir, { recursive: true });
    fs.mkdirSync(elsewhere, { recursive: true });
    const envBefore = [
      "APP_ENV=production",
      "AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000",
      "DB_TYPE=sqlite",
      `DATABASE_URL=${pathToFileURL(path.join(elsewhere, "from-dotenv.db")).href}`,
      `AUTOBYTEUS_LOG_DIR=${path.join(elsewhere, "dotenv-logs")}`,
      "LOG_LEVEL=INFO",
      "",
    ].join("\n");
    fs.writeFileSync(path.join(dataDir, ".env"), envBefore);

    // A clean environment (as under `env -i`) plus the inherited location settings of a shell of the AutoByteus app.
    const environment: NodeJS.ProcessEnv = {
      PATH: process.env.PATH,
      HOME: path.join(root, "home"),
      TMPDIR: process.env.TMPDIR ?? os.tmpdir(),
      LMSTUDIO_HOSTS: "http://127.0.0.1:1",
      AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "",
      DATABASE_URL: pathToFileURL(path.join(elsewhere, "inherited.db")).href,
      AUTOBYTEUS_MEMORY_DIR: path.join(elsewhere, "memory"),
      AUTOBYTEUS_LOG_DIR: path.join(elsewhere, "logs"),
      ...builtServerLaunchEnvironment(),
    };
    let output = "";
    child = spawn(process.execPath, [path.resolve("dist/app.js"), "--data-dir", dataDir, "--host", "127.0.0.1", "--port", "0"],
      { env: environment, stdio: ["ignore", "pipe", "pipe"] });
    child.stdout!.on("data", (chunk: Buffer) => { output += chunk.toString(); });
    child.stderr!.on("data", (chunk: Buffer) => { output += chunk.toString(); });
    const deadline = Date.now() + 90_000;
    while (!output.includes("Server listening on 127.0.0.1:0")) {
      if (child.exitCode !== null) throw new Error(`The server exited: ${output}`);
      if (Date.now() > deadline) throw new Error(`The server did not start: ${output}`);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    // Its own database, migrated by its startup.
    const databasePath = path.join(dataDir, "db", "production.db");
    expect(fs.existsSync(databasePath)).toBe(true);
    const database = new DatabaseSync(databasePath, { readOnly: true });
    try {
      const migrations = database.prepare("SELECT COUNT(*) AS count FROM _prisma_migrations").get() as { count: number };
      expect(migrations.count).toBeGreaterThan(0);
    } finally {
      database.close();
    }
    expect(output).toContain(`DB DIRECTORY: ${path.join(dataDir, "db")}`);
    expect(output).toContain(`MEMORY DIRECTORY: ${path.join(dataDir, "memory")}`);
    expect(output).toContain(`LOGS DIRECTORY: ${path.join(dataDir, "logs")}`);
    expect(fs.existsSync(path.join(dataDir, "logs"))).toBe(true);
    expect(fs.existsSync(path.join(dataDir, "memory"))).toBe(true);

    // Nothing anywhere else, and the retired lines are gone from the .env while every other line stays.
    expect(listFiles(elsewhere)).toEqual([]);
    expect(fs.readFileSync(path.join(dataDir, ".env"), "utf8")).toBe([
      "APP_ENV=production",
      "AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000",
      "LOG_LEVEL=INFO",
      "",
    ].join("\n"));
  }, 120_000);
});
