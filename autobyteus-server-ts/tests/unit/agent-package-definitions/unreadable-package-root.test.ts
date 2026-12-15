import { chmodSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDiskDefinitionServices } from "../../helpers/agent-package-definitions-test-support.js";

/**
 * REQ-015 / BEH-008: a registered package folder that exists but cannot be read must not break
 * other packages' definitions, admission or startup; its own definitions keep their last loaded
 * version with an issue naming the folder (DEC-005).
 */
let base: string;
let dataDir: string;
let external: string;
let services: ReturnType<typeof createDiskDefinitionServices>;

const writeAgent = async (dir: string, name: string) => {
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, "agent.md"), `---\nname: ${name}\ndescription: ${name}\n---\n\nAct.\n`);
};
const writeTeam = async (dir: string, ref: string) => {
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, "team.md"), "---\nname: Crew\ndescription: Crew\n---\n\nCoordinate.\n");
  await fs.writeFile(path.join(dir, "team-config.json"), JSON.stringify({
    coordinatorMemberName: "lead", members: [{ memberName: "lead", ref, refScope: "shared" }],
    handoffs: [], avatarUrl: null, defaultLaunchConfig: null,
  }));
};

/** Whether this process reads a folder that has no permissions (root does; an ordinary user is refused). */
const ignoresPermissions = (() => {
  const folder = mkdtempSync(path.join(os.tmpdir(), "apar-permission-probe-"));
  try {
    chmodSync(folder, 0o000);
    try { readdirSync(folder); return true; } catch { return false; }
  } finally {
    chmodSync(folder, 0o755);
    rmSync(folder, { recursive: true, force: true });
  }
})();

type Reader = "readdir" | "opendir" | "readFile" | "open" | "stat" | "lstat" | "access" | "realpath";
const refusal = (target: string) =>
  Object.assign(new Error(`EACCES: permission denied, '${target}'`), { code: "EACCES", errno: -13, syscall: "access", path: target });
/**
 * What POSIX does for a folder with mode 0o000: listing or opening it, or anything below it, is refused;
 * stat, lstat, access and realpath are refused for anything below it, and the folder itself can still be stat-ed.
 */
const denyReads = (folder: string): void => {
  vi.restoreAllMocks();
  const below = (target: unknown) => typeof target === "string" && target.startsWith(`${folder}${path.sep}`);
  const refuse = (name: Reader, folderToo: boolean) => {
    const read = fs[name] as (...args: unknown[]) => Promise<unknown>;
    vi.spyOn(fs, name).mockImplementation(((target: unknown, ...rest: unknown[]) =>
      below(target) || (folderToo && target === folder) ? Promise.reject(refusal(target as string)) : read.call(fs, target, ...rest)) as never);
  };
  for (const name of ["readdir", "opendir", "readFile", "open"] as const) refuse(name, true);
  for (const name of ["stat", "lstat", "access", "realpath"] as const) refuse(name, false);
};

/**
 * Root reads a folder with no permissions; where this process does, the test stands in the refusal an ordinary user
 * gets (EACCES) through `fs.promises`. Elsewhere the real chmod decides.
 */
const chmod = async (mode: number) => {
  const folder = path.join(external, "agents");
  await fs.chmod(folder, mode);
  if (!ignoresPermissions) return;
  if (mode === 0o000) denyReads(folder);
  else vi.restoreAllMocks();
};

beforeEach(async () => {
  base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "apar-unreadable-")));
  dataDir = path.join(base, "data");
  external = path.join(base, "external");
  await writeAgent(path.join(dataDir, "agents", "alpha"), "Alpha");
  await writeTeam(path.join(dataDir, "agent-teams", "crew"), "alpha");
  await writeAgent(path.join(external, "agents", "ext"), "External");
  services = createDiskDefinitionServices({
    getAgentsDir: () => path.join(dataDir, "agents"),
    getAgentTeamsDir: () => path.join(dataDir, "agent-teams"),
    getAgentOrgsDir: () => path.join(dataDir, "agent-orgs"),
    externalRoots: [external],
  });
});

afterEach(async () => {
  services.close();
  vi.restoreAllMocks();
  await chmod(0o755).catch(() => undefined);
  await fs.rm(base, { recursive: true, force: true });
});

describe("an unreadable registered package folder", () => {
  it("does not block population: other packages, admission and Teams stay available", async () => {
    await chmod(0o000);
    expect((await services.agents.getAllAgentDefinitions()).map((definition) => definition.id)).toEqual(["alpha"]);
    await expect(services.admission.scan()).resolves.toBeDefined();
    expect((await services.admission.requireAvailable("agent_team", "crew")).status).toBe("available");
  });

  it("keeps the folder's definitions at their last loaded version with an issue naming it, then recovers", async () => {
    expect(await services.agents.getAgentDefinitionById("ext")).not.toBeNull();
    await chmod(0o000);
    await services.agents.reloadAgentPackageDefinitions();

    expect((await services.agents.getAgentDefinitionById("ext"))?.name).toBe("External");
    expect(await services.agents.getLoadIssue("ext")).toMatchObject({
      code: "DEFINITION_SOURCE_UNAVAILABLE",
      packageRoot: external,
      reason: expect.stringContaining("could not be read"),
    });
    expect(await services.agents.getLoadIssue("alpha")).toBeNull();

    // A root change for the unreadable folder (as the monitor reports it) also stays isolated.
    services.packageDefinitions.reloader.markPackageFolderChanged(external);
    await expect(services.admission.scan()).resolves.toBeDefined();

    await chmod(0o755);
    await services.agents.reloadAgentPackageDefinitions();
    expect(await services.agents.getLoadIssue("ext")).toBeNull();
  });
});
