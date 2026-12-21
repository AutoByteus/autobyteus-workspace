import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppDataMigrationRegistry } from "../../../src/app-data-migrations/app-data-migration-registry.js";
import {
  APPLICATION_SHORT_FOLDERS_MIGRATION_ID,
  ApplicationShortFoldersMigration,
} from "../../../src/app-data-migrations/migrations/application-short-folders/application-short-folders-migration.js";
import { APPLICATION_SHORT_FOLDERS_PREDECESSORS } from "../../../src/app-data-migrations/migrations/application-short-folders/application-short-folders-predecessors.js";
import { releasedApplicationStorageKey } from "../../../src/app-data-migrations/migrations/application-short-folders/frozen/released-application-storage-key.js";
import { releasedFilesystemWorkspaceId } from "../../../src/app-data-migrations/migrations/application-short-folders/frozen/released-filesystem-workspace-id.js";

/**
 * `20261204_application_short_folders` (autobyteus-732, REQ-012, REQ-013) on synthesized data roots only: folders named
 * by the released key rule, synthesized run records and saved launch overrides. Never user data.
 */
const hex = (value: string): string => Buffer.from(value, "utf-8").toString("hex");
const canonicalId = (packageId: string, localId: string): string => `bundle-app__${hex(packageId)}__${hex(localId)}`;

const LEAD_RADAR = canonicalId("local:/packages/lead-radar", "lead-radar");
const PROOFLINE = canonicalId("local:/packages/proofline", "Proofline");
const LONG = canonicalId(`local:/${"very-long-package-segment/".repeat(12)}brief-studio`, "brief-studio");
const SECOND_LEAD_RADAR = canonicalId("local:/other/lead-radar", "lead-radar");

let appDataDir: string;
let memoryDir: string;
const apps = () => path.join(appDataDir, "applications");
const folder = (name: string) => path.join(apps(), name);
const readJson = (filePath: string) => JSON.parse(fs.readFileSync(filePath, "utf8")) as Record<string, unknown>;
const writeJson = (filePath: string, value: unknown) => {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
};

/** A released storage folder: `db/platform.sqlite` naming its app (or naming none), app files in `runtime/`. */
const releasedFolder = (applicationId: string | null, name: string, options: { recoveryOnly?: boolean } = {}) => {
  fs.mkdirSync(path.join(folder(name), "db"), { recursive: true });
  fs.mkdirSync(path.join(folder(name), "runtime", "uploads"), { recursive: true });
  fs.writeFileSync(path.join(folder(name), "runtime", "uploads", "leads.csv"), "synthetic\n");
  const db = new DatabaseSync(path.join(folder(name), "db", "platform.sqlite"));
  try {
    db.exec(`CREATE TABLE __autobyteus_storage_meta (meta_key TEXT PRIMARY KEY, meta_value TEXT);`);
    db.exec(`CREATE TABLE __autobyteus_run_bindings (binding_id TEXT PRIMARY KEY, summary_json TEXT);`);
    if (applicationId && options.recoveryOnly) {
      db.prepare(`INSERT INTO __autobyteus_run_bindings VALUES ('b1', ?)`).run(JSON.stringify({ applicationId }));
    } else if (applicationId) {
      db.prepare(`INSERT INTO __autobyteus_storage_meta VALUES ('application_id', ?)`).run(applicationId);
    }
  } finally {
    db.close();
  }
  return folder(name);
};

const saveLaunchOverrides = (folderName: string, profiles: Record<string, unknown>) => {
  const db = new DatabaseSync(path.join(folder(folderName), "db", "platform.sqlite"));
  try {
    db.exec(`CREATE TABLE __autobyteus_resource_configurations (slot_key TEXT PRIMARY KEY, resource_ref_json TEXT,
      launch_profile_json TEXT, launch_defaults_json TEXT, updated_at TEXT NOT NULL)`);
    for (const [slot, profile] of Object.entries(profiles)) {
      db.prepare(`INSERT INTO __autobyteus_resource_configurations VALUES (?, NULL, ?, NULL, '2026-12-01')`).run(slot, JSON.stringify(profile));
    }
  } finally {
    db.close();
  }
};

const launchOverrides = (folderName: string): Record<string, unknown> => {
  const db = new DatabaseSync(path.join(folder(folderName), "db", "platform.sqlite"), { readOnly: true });
  try {
    return Object.fromEntries((db.prepare(`SELECT slot_key, launch_profile_json FROM __autobyteus_resource_configurations`).all() as
      Array<{ slot_key: string; launch_profile_json: string }>).map((row) => [row.slot_key, JSON.parse(row.launch_profile_json)]));
  } finally {
    db.close();
  }
};

const folderRows = (): Array<{ application_id: string; folder_name: string }> => {
  const databasePath = path.join(apps(), "_global", "db", "orchestration.sqlite");
  if (!fs.existsSync(databasePath)) return [];
  const db = new DatabaseSync(databasePath, { readOnly: true });
  try {
    return db.prepare(`SELECT application_id, folder_name FROM __autobyteus_application_folders ORDER BY folder_name`).all() as
      Array<{ application_id: string; folder_name: string }>;
  } finally {
    db.close();
  }
};

const run = () => new ApplicationShortFoldersMigration(appDataDir, memoryDir).execute();

beforeEach(() => {
  appDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "autobyteus-732-short-folders-"));
  memoryDir = path.join(appDataDir, "memory");
  fs.mkdirSync(memoryDir, { recursive: true });
});

afterEach(() => {
  fs.rmSync(appDataDir, { recursive: true, force: true });
});

describe("ApplicationShortFoldersMigration (20261204_application_short_folders)", () => {
  it("moves encoded and hashed folders to short names, keeps runtime/ in place, adds workspace/, and records each once", async () => {
    const leadRadarOld = releasedFolder(LEAD_RADAR, releasedApplicationStorageKey(LEAD_RADAR));
    releasedFolder(LONG, releasedApplicationStorageKey(LONG));
    expect(releasedApplicationStorageKey(LONG)).toMatch(/^bundle-app__brief-studio__[a-f0-9]{64}$/);

    const result = await run();

    expect(result.status).toBe("SUCCEEDED");
    expect(folderRows()).toEqual([
      { application_id: LONG, folder_name: "brief-studio" },
      { application_id: LEAD_RADAR, folder_name: "lead-radar" },
    ]);
    expect(fs.existsSync(leadRadarOld)).toBe(false);
    expect(fs.readFileSync(path.join(folder("lead-radar"), "runtime", "uploads", "leads.csv"), "utf8")).toBe("synthetic\n");
    expect(fs.statSync(path.join(folder("lead-radar"), "workspace")).isDirectory()).toBe(true);
    expect(fs.statSync(path.join(folder("brief-studio"), "workspace")).isDirectory()).toBe(true);
  });

  it("finds an app by a recovery query or by its decoded folder name; a folder without identity is left as it is", async () => {
    releasedFolder(PROOFLINE, releasedApplicationStorageKey(PROOFLINE), { recoveryOnly: true });
    releasedFolder(null, encodeURIComponent("My App"));
    fs.mkdirSync(path.join(folder("bundle-app__x__0000000000000000000000000000000000000000000000000000000000000000"), "db"), { recursive: true });
    fs.writeFileSync(path.join(folder("bundle-app__x__0000000000000000000000000000000000000000000000000000000000000000"), "db", "platform.sqlite"), "");
    fs.mkdirSync(folder("stray-folder"));

    const result = await run();

    expect(result.status).toBe("SUCCEEDED_WITH_WARNINGS");
    // The decoded ID "My App" is no safe folder name: `app`.
    expect(folderRows()).toEqual([
      { application_id: "My App", folder_name: "app" },
      { application_id: PROOFLINE, folder_name: "proofline" },
    ]);
    expect(fs.existsSync(folder("bundle-app__x__0000000000000000000000000000000000000000000000000000000000000000"))).toBe(true);
    expect(fs.existsSync(folder("stray-folder"))).toBe(true);
    expect(result.summary.details.filter((detail) => detail.status === "SKIPPED").map((detail) => detail.itemId).sort())
      .toEqual(["bundle-app__x__0000000000000000000000000000000000000000000000000000000000000000", "stray-folder"]);
  });

  it("gives -2 to a second package with the same local ID (in application-ID order) and to a name already on disk", async () => {
    releasedFolder(LEAD_RADAR, releasedApplicationStorageKey(LEAD_RADAR));
    releasedFolder(SECOND_LEAD_RADAR, releasedApplicationStorageKey(SECOND_LEAD_RADAR));
    fs.mkdirSync(folder("proofline"));
    releasedFolder(PROOFLINE, releasedApplicationStorageKey(PROOFLINE));

    await run();

    const [first, second] = [LEAD_RADAR, SECOND_LEAD_RADAR].sort();
    expect(folderRows().filter((row) => row.folder_name.startsWith("lead-radar"))).toEqual([
      { application_id: first, folder_name: "lead-radar" },
      { application_id: second, folder_name: "lead-radar-2" },
    ]);
    expect(folderRows().find((row) => row.application_id === PROOFLINE)?.folder_name).toBe("proofline-2");
  });

  it("rewrites every reference into a moved folder: run metadata, nested team trees, the indexes, workspaces.json, saved launch overrides", async () => {
    const oldRoot = releasedFolder(LEAD_RADAR, releasedApplicationStorageKey(LEAD_RADAR));
    const otherOldRoot = releasedFolder(PROOFLINE, releasedApplicationStorageKey(PROOFLINE));
    const userFolder = path.join(appDataDir, "user-projects", "site");
    writeJson(path.join(memoryDir, "agents", "run-1", "run_metadata.json"), { runId: "run-1", workspaceRootPath: path.join(oldRoot, "runtime") });
    writeJson(path.join(memoryDir, "agents", "run-2", "run_metadata.json"), { runId: "run-2", workspaceRootPath: userFolder });
    writeJson(path.join(memoryDir, "run_history_index.json"), { version: 2, rows: [{ runId: "run-1", workspaceRootPath: path.join(oldRoot, "runtime") }] });
    writeJson(path.join(memoryDir, "agent_teams", "team-1", "team_run_execution_tree.json"), {
      rootTeam: {
        defaultLaunchConfiguration: { workspaceRootPath: oldRoot },
        members: [
          { memberAddress: "/a", launchConfiguration: { workspaceRootPath: path.join(oldRoot, "runtime", "deep") } },
          { subTeam: { defaultLaunchConfiguration: { workspaceRootPath: path.join(otherOldRoot, "runtime") } } },
        ],
      },
    });
    writeJson(path.join(memoryDir, "team_run_history_index.json"), { rows: [{ teamRunId: "team-1", workspaceRootPath: oldRoot }] });
    writeJson(path.join(memoryDir, "imports", "peer", "agents", "run-9", "run_metadata.json"), { workspaceRootPath: path.join(oldRoot, "runtime") });
    const oldWorkspaceId = releasedFilesystemWorkspaceId(path.join(oldRoot, "runtime"));
    writeJson(path.join(appDataDir, "workspaces.json"), { [oldWorkspaceId]: path.join(oldRoot, "runtime"), agent_ws_user: userFolder });
    saveLaunchOverrides(releasedApplicationStorageKey(LEAD_RADAR), {
      writer: { kind: "AGENT", workspaceRootPath: path.join(oldRoot, "runtime", "drafts"), llmModelIdentifier: "m" },
      team: {
        kind: "AGENT_TEAM",
        defaults: { workspaceRootPath: path.join(oldRoot, "runtime") },
        memberProfiles: [{ memberRouteKey: "a", workspaceRootPath: path.join(otherOldRoot, "runtime") }],
      },
    });

    const result = await run();

    expect(result.status).toBe("SUCCEEDED");
    const newRoot = folder("lead-radar");
    const otherNewRoot = folder("proofline");
    expect(readJson(path.join(memoryDir, "agents", "run-1", "run_metadata.json")).workspaceRootPath).toBe(path.join(newRoot, "runtime"));
    expect(readJson(path.join(memoryDir, "agents", "run-2", "run_metadata.json")).workspaceRootPath).toBe(userFolder);
    expect(readJson(path.join(memoryDir, "run_history_index.json"))).toEqual({ version: 2, rows: [{ runId: "run-1", workspaceRootPath: path.join(newRoot, "runtime") }] });
    expect(readJson(path.join(memoryDir, "agent_teams", "team-1", "team_run_execution_tree.json"))).toEqual({
      rootTeam: {
        defaultLaunchConfiguration: { workspaceRootPath: newRoot },
        members: [
          { memberAddress: "/a", launchConfiguration: { workspaceRootPath: path.join(newRoot, "runtime", "deep") } },
          { subTeam: { defaultLaunchConfiguration: { workspaceRootPath: path.join(otherNewRoot, "runtime") } } },
        ],
      },
    });
    expect(readJson(path.join(memoryDir, "team_run_history_index.json"))).toEqual({ rows: [{ teamRunId: "team-1", workspaceRootPath: newRoot }] });
    // Another node's imported memory names that node's paths: untouched.
    expect(readJson(path.join(memoryDir, "imports", "peer", "agents", "run-9", "run_metadata.json")).workspaceRootPath).toBe(path.join(oldRoot, "runtime"));
    expect(readJson(path.join(appDataDir, "workspaces.json"))).toEqual({
      agent_ws_user: userFolder,
      [releasedFilesystemWorkspaceId(path.join(newRoot, "runtime"))]: path.join(newRoot, "runtime"),
    });
    expect(launchOverrides("lead-radar")).toEqual({
      writer: { kind: "AGENT", workspaceRootPath: path.join(newRoot, "runtime", "drafts"), llmModelIdentifier: "m" },
      team: {
        kind: "AGENT_TEAM",
        defaults: { workspaceRootPath: path.join(newRoot, "runtime") },
        memberProfiles: [{ memberRouteKey: "a", workspaceRootPath: path.join(otherNewRoot, "runtime") }],
      },
    });

    // Idempotent: a second attempt finds every folder recorded and nothing left to rewrite.
    const again = await run();
    expect(again.status).toBe("SUCCEEDED");
    expect(again.summary.details).toEqual([]);
  });

  it("resumes an attempt interrupted after the rename (no row) and one interrupted after the row (references left)", async () => {
    // After the rename: the folder has its short name and no row; it is recorded under that name without another rename.
    releasedFolder(LEAD_RADAR, "lead-radar");
    // After the row: the folder is recorded, its references still hold the old prefix.
    releasedFolder(PROOFLINE, "proofline");
    const proofOld = folder(releasedApplicationStorageKey(PROOFLINE));
    const db = new DatabaseSync((fs.mkdirSync(path.join(apps(), "_global", "db"), { recursive: true }), path.join(apps(), "_global", "db", "orchestration.sqlite")));
    db.exec(`CREATE TABLE __autobyteus_application_folders (application_id TEXT PRIMARY KEY, folder_name TEXT NOT NULL UNIQUE)`);
    db.prepare(`INSERT INTO __autobyteus_application_folders VALUES (?, 'proofline')`).run(PROOFLINE);
    db.close();
    writeJson(path.join(memoryDir, "agents", "run-1", "run_metadata.json"), { workspaceRootPath: path.join(proofOld, "runtime") });

    const result = await run();

    expect(result.status).toBe("SUCCEEDED");
    expect(folderRows()).toEqual([
      { application_id: LEAD_RADAR, folder_name: "lead-radar" },
      { application_id: PROOFLINE, folder_name: "proofline" },
    ]);
    expect(readJson(path.join(memoryDir, "agents", "run-1", "run_metadata.json")).workspaceRootPath).toBe(path.join(folder("proofline"), "runtime"));
  });

  it("leaves a recorded folder untouched even when it has no storage_meta yet (AR-014), and adds no row", async () => {
    // A `config` on a fresh data dir killed after creating the folder, before it wrote storage_meta.
    fs.mkdirSync(path.join(folder("lead-radar"), "db"), { recursive: true });
    fs.writeFileSync(path.join(folder("lead-radar"), "db", "platform.sqlite"), "");
    const db = new DatabaseSync((fs.mkdirSync(path.join(apps(), "_global", "db"), { recursive: true }), path.join(apps(), "_global", "db", "orchestration.sqlite")));
    db.exec(`CREATE TABLE __autobyteus_application_folders (application_id TEXT PRIMARY KEY, folder_name TEXT NOT NULL UNIQUE)`);
    db.prepare(`INSERT INTO __autobyteus_application_folders VALUES (?, 'lead-radar')`).run(LEAD_RADAR);
    db.close();

    const result = await run();

    expect(result.status).toBe("SUCCEEDED");
    expect(folderRows()).toEqual([{ application_id: LEAD_RADAR, folder_name: "lead-radar" }]);
    expect(fs.existsSync(folder("lead-radar"))).toBe(true);
  });

  it("leaves a folder whose app already has a row under another name untouched, with a warning, and inserts no second row", async () => {
    releasedFolder(LEAD_RADAR, releasedApplicationStorageKey(LEAD_RADAR));
    releasedFolder(LEAD_RADAR, "lead-radar-copy");
    const db = new DatabaseSync((fs.mkdirSync(path.join(apps(), "_global", "db"), { recursive: true }), path.join(apps(), "_global", "db", "orchestration.sqlite")));
    db.exec(`CREATE TABLE __autobyteus_application_folders (application_id TEXT PRIMARY KEY, folder_name TEXT NOT NULL UNIQUE)`);
    db.prepare(`INSERT INTO __autobyteus_application_folders VALUES (?, 'lead-radar-copy')`).run(LEAD_RADAR);
    db.close();

    const result = await run();

    expect(result.status).toBe("SUCCEEDED_WITH_WARNINGS");
    expect(folderRows()).toEqual([{ application_id: LEAD_RADAR, folder_name: "lead-radar-copy" }]);
    expect(fs.existsSync(folder(releasedApplicationStorageKey(LEAD_RADAR)))).toBe(true);
  });

  it("is appended after every earlier migration, holds back application_storage, and classifies every earlier migration (none writes an old folder path late)", () => {
    const ids = new AppDataMigrationRegistry().listDefinitions().map((definition) => definition.id);
    const at = ids.indexOf(APPLICATION_SHORT_FOLDERS_MIGRATION_ID);
    // Only autobyteus-737's and 739's follow it: the Tailscale extension's id, the peers' provider, sandboxes to computers (no application folder).
    expect(ids.slice(at + 1, ids.indexOf("20261216_remove_old_model_routing_logs") + 1)).toEqual(["20261206_extension_private_network_tailscale_id", "20261206_peer_private_network_provider",
      "20261207_sandboxes_to_computers", "20261211_remove_docker_desktop_computers", "20261216_remove_old_model_routing_logs"]);
    expect(Object.keys(APPLICATION_SHORT_FOLDERS_PREDECESSORS).sort()).toEqual(ids.slice(0, at).sort());
    const definition = new AppDataMigrationRegistry().getDefinition(APPLICATION_SHORT_FOLDERS_MIGRATION_ID)!;
    expect(definition).toMatchObject({ requiredOnStartup: true, executionPolicy: "STARTUP_ONLY", holdsBackCapabilities: ["application_storage"] });
    expect(definition.prerequisiteMigrationIds ?? []).toEqual([]);
  });
});
