import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  APPLICATION_DATABASE_BUSY_TIMEOUT_MS,
  openApplicationDatabase,
} from "../../../src/application-storage/utils/open-application-database.js";

/**
 * autobyteus-39 CR-006: an application storage database waits for another connection's lock up to the bound, then
 * fails with SQLITE_BUSY as before. Real timing, real file locks.
 */
describe("openApplicationDatabase", () => {
  let dir = "";
  let file = "";

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "open-app-db-"));
    file = path.join(dir, "platform.sqlite");
    const db = new DatabaseSync(file);
    db.exec("CREATE TABLE t (v TEXT)");
    db.close();
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const write = (db: DatabaseSync) => {
    db.exec("BEGIN IMMEDIATE");
    db.prepare("INSERT INTO t (v) VALUES (?)").run("x");
    db.exec("COMMIT");
  };

  it("waits for the bound Prisma uses, 5 s", () => {
    expect(APPLICATION_DATABASE_BUSY_TIMEOUT_MS).toBe(5000);
  });

  it("waits out a lock another process holds for 1 s, then writes", async () => {
    // Another process (as the host or the command would be) holds an exclusive lock for 1 s.
    const holder = spawn(process.execPath, ["-e", `
      const { DatabaseSync } = require("node:sqlite");
      const db = new DatabaseSync(${JSON.stringify(file)});
      db.exec("BEGIN EXCLUSIVE");
      process.stdout.write("locked\\n");
      setTimeout(() => { db.exec("ROLLBACK"); db.close(); }, 1000);
    `], { stdio: ["ignore", "pipe", "inherit"] });
    await new Promise<void>((resolve, reject) => {
      holder.stdout!.on("data", (chunk) => { if (String(chunk).includes("locked")) resolve(); });
      holder.once("error", reject);
    });

    const started = Date.now();
    const db = openApplicationDatabase(file);
    try {
      write(db);
    } finally {
      db.close();
    }
    const waited = Date.now() - started;
    await new Promise((resolve) => holder.once("exit", resolve));
    expect(waited).toBeGreaterThanOrEqual(500);
    expect(waited).toBeLessThan(APPLICATION_DATABASE_BUSY_TIMEOUT_MS);
    const check = openApplicationDatabase(file, { readOnly: true });
    try {
      expect(check.prepare("SELECT count(*) AS n FROM t").get()).toEqual({ n: 1 });
    } finally {
      check.close();
    }
  }, 20_000);

  it("gives up at the bound on a lock that is never released, with SQLITE_BUSY", () => {
    const holder = new DatabaseSync(file);
    holder.exec("BEGIN EXCLUSIVE");
    const started = Date.now();
    const db = openApplicationDatabase(file);
    try {
      expect(() => write(db)).toThrow(/database is locked/);
    } finally {
      db.close();
      holder.exec("ROLLBACK");
      holder.close();
    }
    const waited = Date.now() - started;
    expect(waited).toBeGreaterThanOrEqual(APPLICATION_DATABASE_BUSY_TIMEOUT_MS - 250);
    expect(waited).toBeLessThan(APPLICATION_DATABASE_BUSY_TIMEOUT_MS + 3000);
  }, 20_000);

  it("a read-only open waits too", () => {
    const holder = new DatabaseSync(file);
    holder.exec("BEGIN EXCLUSIVE");
    const started = Date.now();
    const db = openApplicationDatabase(file, { readOnly: true });
    try {
      expect(() => db.prepare("SELECT count(*) AS n FROM t").get()).toThrow(/database is locked/);
    } finally {
      db.close();
      holder.exec("ROLLBACK");
      holder.close();
    }
    expect(Date.now() - started).toBeGreaterThanOrEqual(APPLICATION_DATABASE_BUSY_TIMEOUT_MS - 250);
  }, 20_000);
});
