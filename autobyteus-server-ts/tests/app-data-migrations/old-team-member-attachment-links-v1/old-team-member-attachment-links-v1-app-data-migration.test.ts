import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  OLD_TEAM_MEMBER_ATTACHMENT_LINKS_PREREQUISITES,
  OLD_TEAM_MEMBER_ATTACHMENT_LINKS_V1_MIGRATION_ID as ID,
  OldTeamMemberAttachmentLinksV1AppDataMigration,
} from "../../../src/app-data-migrations/migrations/old-team-member-attachment-links-v1/old-team-member-attachment-links-v1-app-data-migration.js";
import { OLD_TEAM_MEMBER_ATTACHMENT_LINKS_PREDECESSORS } from "../../../src/app-data-migrations/migrations/old-team-member-attachment-links-v1/old-team-member-attachment-links-predecessors.js";
import { AppDataMigrationRegistry } from "../../../src/app-data-migrations/app-data-migration-registry.js";

/**
 * `20261203_old_team_member_attachment_links_v1` (autobyteus-708 R2-b; REQ-R2-2, AC-R2-2; AR-003, AR-005) on a
 * hand-built data root (TESTING.md): no user data. The owner is proven per kind by the folder holding the trace:
 * K1 a Team member (its Team's tree), K2 a run of its own (its own folder), K3 a Team unit of an Org container.
 */
const FILE = "ctx_0123456789ab__image.png";
const NOTES = "ctx_0123456789cd__notes.txt";
const ELSEWHERE = "ctx_0123456789ef__elsewhere.png";
const old = (x: string, selector: string, file = FILE) => `/rest/team-runs/${x}/members/${selector}/context-files/${file}`;
const teamLink = (team: string, run: string, file = FILE) => `/rest/team-runs/${team}/agent-runs/${run}/context-files/${file}`;
const runLink = (run: string, file = FILE) => `/rest/runs/${run}/context-files/${file}`;

let root = "", appDataDir = "", memoryDir = "";
const put = (relative: string, text: string) => {
  const file = path.join(memoryDir, relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};
const read = (relative: string) => fs.readFileSync(path.join(memoryDir, relative), "utf8");
const migration = () => new OldTeamMemberAttachmentLinksV1AppDataMigration(appDataDir, memoryDir);
const backups = () => path.join(appDataDir, "app-data-migration-backups", ID);
const tree = (members: readonly [string, string][], extra: Record<string, unknown> = {}) => JSON.stringify({
  ...extra, rootTeam: { address: "/", coordinatorAddress: members[0]![0], members: members.map(([address, agentRunId]) => ({ address, agentRunId, role: null })) },
});
/** A trace whose user row holds `images` and one file attachment; a later assistant row and a prose mention stay. */
const trace = (images: string[], fileUri: string) => [
  JSON.stringify({ id: "rt_1", trace_type: "user", content: `see ${images[0] ?? ""} /members/ in prose`, media: { images }, file_attachments: [{ uri: fileUri, file_type: "text", file_name: "notes.txt" }] }),
  JSON.stringify({ id: "rt_2", trace_type: "assistant", content: "Attachment received." }),
  "",
].join("\n");
const userRow = (relative: string) => JSON.parse(read(relative).split("\n")[0]!) as { content: string; media: { images: string[] }; file_attachments: { uri: string }[] };

/** K1: Team `crew` with members /worker and /reviewer; K2: own run `solo`; K3: an Org's Team unit `unit_team`. */
const K1 = "agent_teams/crew/worker_run/raw_traces_active.jsonl";
const K1_ARCHIVED = "agent_teams/crew/worker_run/raw_traces_000001.jsonl";
const K2 = "agents/solo/raw_traces_active.jsonl";
const K3 = "agent_teams/unit_team/lead_run/raw_traces_active.jsonl";
const seed = () => {
  put("agent_teams/crew/team_run_execution_tree.json", tree([["/worker", "worker_run"], ["/reviewer", "reviewer_run"]]));
  for (const run of ["worker_run", "reviewer_run"]) { put(`agent_teams/crew/${run}/context_files/${FILE}`, "png"); put(`agent_teams/crew/${run}/context_files/${NOTES}`, "notes"); }
  // Old forms: the encoded address, the bare name, and another member's file (proven through the tree).
  put(K1, trace([old("old_org_or_host", "%2Fworker"), old("crew", "reviewer")], old("crew", "worker", NOTES)));
  put(K1_ARCHIVED, trace([old("crew", "%2Fworker")], old("crew", "worker", NOTES)));
  put("agents/solo/context_files/" + FILE, "png");
  put("agents/solo/context_files/" + NOTES, "notes");
  put(K2, trace([old("old_team", "%2Fsolo")], old("old_team", "%2Fsolo", NOTES)));
  put("agent_teams/unit_team/team_run_execution_tree.json", tree([["/lead", "lead_run"]], { containedIn: { orgRunId: "studio_org" } }));
  put(`agent_teams/unit_team/lead_run/context_files/${FILE}`, "png");
  put(`agent_teams/unit_team/lead_run/context_files/${NOTES}`, "notes");
  put(K3, trace([old("studio_org", "%2Flead")], old("studio_org", "lead", NOTES)));
};

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "old-member-links-"));
  appDataDir = path.join(root, "app-data");
  memoryDir = path.join(appDataDir, "memory");
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  seed();
});
afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(root, { recursive: true, force: true });
});

describe("20261203_old_team_member_attachment_links_v1", () => {
  it("K1, K2, K3: converts every provable old link to the link served today; every other byte stays; no backup is left", async () => {
    const originals = Object.fromEntries([K1, K1_ARCHIVED, K2, K3].map((relative) => [relative, read(relative)]));
    const result = await migration().execute();
    expect(result).toMatchObject({ status: "SUCCEEDED", summary: { scannedCount: 4, migratedCount: 4, skippedCount: 0, failedCount: 0 } });
    expect(userRow(K1).media.images).toEqual([teamLink("crew", "worker_run"), teamLink("crew", "reviewer_run")]);
    expect(userRow(K1).file_attachments[0]!.uri).toBe(teamLink("crew", "worker_run", NOTES));
    expect(userRow(K1_ARCHIVED).media.images).toEqual([teamLink("crew", "worker_run")]);
    expect(userRow(K2).media.images).toEqual([runLink("solo")]);
    expect(userRow(K3).media.images).toEqual([teamLink("unit_team", "lead_run")]);
    expect(userRow(K3).file_attachments[0]!.uri).toBe(teamLink("unit_team", "lead_run", NOTES));
    for (const [relative, original] of Object.entries(originals)) {
      const [before, after] = [original.split("\n"), read(relative).split("\n")];
      expect(after.length).toBe(before.length);
      expect(after.slice(1)).toEqual(before.slice(1)); // the other lines keep their bytes
      expect(JSON.parse(after[0]!).content).toBe(JSON.parse(before[0]!).content); // prose is never a link
    }
    expect(fs.existsSync(backups())).toBe(false);
  });

  it("leaves every unprovable link as it is, names each in a SKIPPED detail, and succeeds with warnings", async () => {
    // Two members match the last segment `x`; no member matches `ghost`; the member's file is missing; an absolute URL;
    // a K2 link to a file only another run holds; a Team member with no tree beside it.
    put("agent_teams/pair/team_run_execution_tree.json", tree([["/a/x", "a_run"], ["/b/x", "b_run"]]));
    put(`agent_teams/pair/a_run/context_files/${FILE}`, "png");
    const pair = "agent_teams/pair/a_run/raw_traces_active.jsonl";
    put(pair, trace([old("pair", "x"), old("pair", "ghost"), old("pair", "%2Fa%2Fx", NOTES)], `http://127.0.0.1:8000${old("pair", "%2Fa%2Fx")}`));
    put(K2, trace([old("old_team", "%2Fsolo", ELSEWHERE)], old("old_team", "%2Fsolo")));
    const orphan = "agent_teams/no_tree/m_run/raw_traces_active.jsonl";
    put(`agent_teams/no_tree/m_run/context_files/${FILE}`, "png");
    put(orphan, trace([old("no_tree", "m")], old("no_tree", "m")));
    const untouched = { pair: read(pair), orphan: read(orphan) };

    const result = await migration().execute();
    expect(result.status).toBe("SUCCEEDED_WITH_WARNINGS");
    expect(read(pair)).toBe(untouched.pair);
    expect(read(orphan)).toBe(untouched.orphan);
    // K2: the provable link converts, the other stays in the same file.
    expect(userRow(K2).media.images).toEqual([old("old_team", "%2Fsolo", ELSEWHERE)]);
    expect(userRow(K2).file_attachments[0]!.uri).toBe(runLink("solo"));
    const skipped = result.summary.details.filter((detail) => detail.status === "SKIPPED").map((detail) => `${detail.itemId} | ${detail.message}`);
    expect(skipped).toEqual(expect.arrayContaining([
      expect.stringMatching(/a_run\/raw_traces_active\.jsonl line 1\.media\.images\[0\] \| .*2 members of this Team match 'x'/),
      expect.stringMatching(/media\.images\[1\] \| .*no member of this Team matches 'ghost'/),
      expect.stringMatching(/media\.images\[2\] \| .*its file is not in member '\/a\/x''s context_files/),
      expect.stringMatching(/file_attachments\[0\]\.uri \| .*not the stored link form/),
      expect.stringMatching(/agents\/solo\/raw_traces_active\.jsonl line 1\.media\.images\[0\] \| .*not in this run's own context_files/),
      expect.stringMatching(/no_tree\/m_run\/raw_traces_active\.jsonl line 1\.media\.images\[0\] \| .*no Team tree beside this member/),
    ]));
    expect(skipped.filter((line) => line.includes("left as it is")).length).toBe(7);
  });

  it("K4: a run of its own converts its own Team-route links (a task run 20261017 moved); another run's Team-route link is not read", async () => {
    const K4 = "agents/moved/raw_traces_active.jsonl";
    put(`agents/moved/context_files/${FILE}`, "png");
    put(`agents/moved/context_files/${NOTES}`, "notes");
    // Its own links under any Team (the Team proves nothing), another run's link, and its own link to a file it does not hold.
    put(K4, trace([teamLink("old_team", "moved"), teamLink("crew", "worker_run"), teamLink("crew", "moved", ELSEWHERE)], teamLink("crew", "moved", NOTES)));
    // A Team member's Team-route link is today's served form: never read.
    const member = "agent_teams/crew/reviewer_run/raw_traces_active.jsonl";
    put(member, trace([teamLink("crew", "reviewer_run")], teamLink("crew", "reviewer_run", NOTES)));
    const memberBefore = read(member);
    const before = read(K4).split("\n");

    const result = await migration().execute();
    expect(result.status).toBe("SUCCEEDED_WITH_WARNINGS");
    expect(userRow(K4).media.images).toEqual([runLink("moved"), teamLink("crew", "worker_run"), teamLink("crew", "moved", ELSEWHERE)]);
    expect(userRow(K4).file_attachments[0]!.uri).toBe(runLink("moved", NOTES));
    expect(read(K4).split("\n").slice(1)).toEqual(before.slice(1));
    expect(read(member)).toBe(memberBefore);
    const moved = result.summary.details.filter((detail) => detail.itemId.startsWith("agents/moved/"));
    expect(moved.map((detail) => `${detail.status} ${detail.itemId} | ${detail.message}`)).toEqual([
      expect.stringMatching(/^SKIPPED agents\/moved\/raw_traces_active\.jsonl line 1\.media\.images\[2\] \| left as it is: its file is not in this run's own context_files/),
      "MIGRATED agents/moved/raw_traces_active.jsonl | 2 link(s) converted to the form served today",
    ]);
    expect(fs.existsSync(backups())).toBe(false);
  });

  it("K5: a delegated run converts its own Org-route links; an Org agent unit, another run's link and a Team member's are not touched (SR-007)", async () => {
    const orgLink = (org: string, run: string, file = FILE) => `/rest/agent-org-runs/${org}/agent-runs/${run}/context-files/${file}`;
    const own = (run: string) => { put(`agents/${run}/context_files/${FILE}`, "png"); put(`agents/${run}/context_files/${NOTES}`, "notes"); };
    // S-5: an Org member's delegated run (`delegatedFrom`, no `containedIn`).
    const K5 = "agents/delegated/raw_traces_active.jsonl";
    own("delegated");
    put("agents/delegated/run_metadata.json", JSON.stringify({ runId: "delegated", delegatedFrom: { kind: "agent_org", runId: "studio_org", delegatorAgentRunId: "unit_run" } }));
    put(K5, trace([orgLink("studio_org", "delegated"), orgLink("studio_org", "unit_run"), orgLink("studio_org", "delegated", ELSEWHERE)], orgLink("other_org", "delegated", NOTES)));
    // The member's own Org agent unit (`containedIn`): its Org-route link is the form today's app writes and serves.
    const unit = "agents/unit_run/raw_traces_active.jsonl";
    own("unit_run");
    put("agents/unit_run/run_metadata.json", JSON.stringify({ runId: "unit_run", address: "/analyst", containedIn: { orgRunId: "studio_org", address: "/analyst" } }));
    put(unit, trace([orgLink("studio_org", "unit_run")], orgLink("studio_org", "unit_run", NOTES)));
    // Runs whose metadata cannot tell: none, and not JSON.
    const noMetadata = "agents/no_metadata/raw_traces_active.jsonl";
    own("no_metadata");
    put(noMetadata, trace([orgLink("studio_org", "no_metadata")], orgLink("studio_org", "no_metadata", NOTES)));
    const brokenMetadata = "agents/broken_metadata/raw_traces_active.jsonl";
    own("broken_metadata");
    put("agents/broken_metadata/run_metadata.json", "{ not json");
    put(brokenMetadata, trace([orgLink("studio_org", "broken_metadata")], orgLink("studio_org", "broken_metadata", NOTES)));
    // A Team unit's member keeps its Team's folder; its Org-route link is served today and never read.
    const member = "agent_teams/unit_team/lead_run/raw_traces_active.jsonl";
    put(member, trace([orgLink("studio_org", "lead_run")], orgLink("studio_org", "lead_run", NOTES)));
    const untouched = Object.fromEntries([unit, noMetadata, brokenMetadata, member].map((relative) => [relative, read(relative)]));

    const result = await migration().execute();
    expect(result.status).toBe("SUCCEEDED_WITH_WARNINGS");
    expect(userRow(K5).media.images).toEqual([runLink("delegated"), orgLink("studio_org", "unit_run"), orgLink("studio_org", "delegated", ELSEWHERE)]);
    expect(userRow(K5).file_attachments[0]!.uri).toBe(runLink("delegated", NOTES));
    for (const [relative, text] of Object.entries(untouched)) expect(read(relative)).toBe(text);
    const named = (prefix: string) => result.summary.details.filter((detail) => detail.itemId.startsWith(prefix)).map((detail) => `${detail.status} ${detail.itemId} | ${detail.message}`);
    expect(named("agents/delegated/")).toEqual([
      expect.stringMatching(/^SKIPPED agents\/delegated\/raw_traces_active\.jsonl line 1\.media\.images\[2\] \| left as it is: its file is not in this run's own context_files/),
      "MIGRATED agents/delegated/raw_traces_active.jsonl | 2 link(s) converted to the form served today",
    ]);
    expect(named("agents/unit_run/")).toEqual([]);
    expect(named("agents/no_metadata/")).toEqual([
      "SKIPPED agents/no_metadata/raw_traces_active.jsonl line 1.media.images[0] | left as it is: its run has no run_metadata.json to tell whether it is a delegated run",
      "SKIPPED agents/no_metadata/raw_traces_active.jsonl line 1.file_attachments[0].uri | left as it is: its run has no run_metadata.json to tell whether it is a delegated run",
    ]);
    expect(named("agents/broken_metadata/")).toEqual([
      "SKIPPED agents/broken_metadata/raw_traces_active.jsonl line 1.media.images[0] | left as it is: its run's run_metadata.json is not valid JSON",
      "SKIPPED agents/broken_metadata/raw_traces_active.jsonl line 1.file_attachments[0].uri | left as it is: its run's run_metadata.json is not valid JSON",
    ]);
  });

  it("a second attempt finds every file current and changes nothing (no backup, no rewrite)", async () => {
    await migration().execute();
    const after = Object.fromEntries([K1, K1_ARCHIVED, K2, K3].map((relative) => [relative, read(relative)]));
    const renames = vi.spyOn(fsp, "rename");
    const again = await migration().execute();
    expect(again).toMatchObject({ status: "SUCCEEDED", summary: { scannedCount: 4, migratedCount: 0, failedCount: 0 } });
    expect(renames).not.toHaveBeenCalled();
    for (const [relative, text] of Object.entries(after)) expect(read(relative)).toBe(text);
  });

  it("what an interrupted attempt left is never restored over a converted file, and goes; a still-old file's left copy is replaced", async () => {
    await migration().execute();
    const converted = read(K1);
    const leftCopy = path.join(backups(), "memory", K1);
    fs.mkdirSync(path.dirname(leftCopy), { recursive: true });
    fs.writeFileSync(leftCopy, "a copy from an interrupted attempt");
    const leftTemporary = path.join(memoryDir, path.dirname(K1), `.raw_traces_active.jsonl.${ID}.tmp`);
    fs.writeFileSync(leftTemporary, "partial");
    // K3 is old again (its rename never happened), with a stale copy beside it.
    const oldK3 = trace([old("studio_org", "%2Flead")], old("studio_org", "lead", NOTES));
    put(K3, oldK3);
    const staleCopy = path.join(backups(), "memory", K3);
    fs.mkdirSync(path.dirname(staleCopy), { recursive: true });
    fs.writeFileSync(staleCopy, "stale");

    expect((await migration().execute()).status).toBe("SUCCEEDED");
    expect(read(K1)).toBe(converted);
    expect(userRow(K3).media.images).toEqual([teamLink("unit_team", "lead_run")]);
    expect(fs.existsSync(backups())).toBe(false);
    expect(fs.existsSync(leftTemporary)).toBe(false);
  });

  it("a failed rewrite restores the original byte for byte, fails the attempt with no copy left, and the next start converts it", async () => {
    const target = path.join(memoryDir, K2);
    const original = read(K2);
    const rename = fsp.rename.bind(fsp);
    vi.spyOn(fsp, "rename").mockImplementation(async (from, to) => {
      if (to === target && String(from).endsWith(`${ID}.tmp`)) throw Object.assign(new Error("injected write error"), { code: "EIO" });
      return rename(from, to);
    });
    const failed = await migration().execute();
    expect(failed.status).toBe("FAILED");
    expect(failed.summary.details.filter((detail) => detail.status === "FAILED").map((detail) => detail.itemId)).toEqual([K2]);
    expect(read(K2)).toBe(original);
    expect(fs.existsSync(path.join(backups(), "memory", K2))).toBe(false);
    expect(userRow(K3).media.images).toEqual([teamLink("unit_team", "lead_run")]);
    vi.mocked(fsp.rename).mockRestore();
    const retried = await migration().execute();
    expect(retried).toMatchObject({ status: "SUCCEEDED", summary: { migratedCount: 1 } });
    expect(userRow(K2).media.images).toEqual([runLink("solo")]);
    expect(fs.existsSync(backups())).toBe(false);
  });

  it("a rewrite that does not read back as written is restored too", async () => {
    const target = path.join(memoryDir, K3);
    const original = read(K3);
    const readFile = fsp.readFile.bind(fsp);
    let reads = 0;
    vi.spyOn(fsp, "readFile").mockImplementation((async (file: string, options?: unknown) => {
      if (file === target && options === "utf8" && reads++ === 0) return "torn";
      return readFile(file, options as never);
    }) as never);
    const result = await migration().execute();
    expect(result.status).toBe("FAILED");
    expect(read(K3)).toBe(original);
  });

  it("leaves a file it cannot parse exactly as it is, counted, and succeeds with warnings", async () => {
    const broken = `${read(K1).split("\n")[0]}\n{"id":"cut-off","trace_type":"us`;
    put(K1, broken);
    const result = await migration().execute();
    expect(result.status).toBe("SUCCEEDED_WITH_WARNINGS");
    expect(read(K1)).toBe(broken);
    expect(result.summary.details.find((detail) => detail.itemId === K1)?.message).toMatch(/^left unchanged: /);
  });

  it("on an install with nothing to repair: scans every trace, converts none, writes nothing", async () => {
    fs.rmSync(memoryDir, { recursive: true, force: true });
    put("agent_teams/crew/team_run_execution_tree.json", tree([["/worker", "worker_run"]]));
    put(`agent_teams/crew/worker_run/context_files/${FILE}`, "png");
    put(K1, trace([teamLink("crew", "worker_run")], teamLink("crew", "worker_run")));
    put("agents/solo/raw_traces_active.jsonl", trace([runLink("solo")], runLink("solo")));
    const before = [K1, K2].map(read);
    const renames = vi.spyOn(fsp, "rename");
    expect(await migration().execute()).toMatchObject({ status: "SUCCEEDED", summary: { scannedCount: 2, migratedCount: 0, skippedCount: 2, failedCount: 0 } });
    expect(renames).not.toHaveBeenCalled();
    expect([K1, K2].map(read)).toEqual(before);
    expect(fs.existsSync(path.join(appDataDir, "app-data-migration-backups"))).toBe(false);
  });

  it("is registered last, dated after every released migration, after the three that place its run folders; every earlier migration is classified", () => {
    const definitions = new AppDataMigrationRegistry().listDefinitions();
    const ids = definitions.map((definition) => definition.id);
    expect(ids.at(-1)).toBe(ID);
    const released = JSON.parse(fs.readFileSync(path.resolve("src/app-data-migrations/released-migration-order.json"), "utf8")) as string[];
    expect(released).not.toContain(ID);
    for (const id of released) expect(id.slice(0, 8) < ID.slice(0, 8)).toBe(true);
    expect(Object.keys(OLD_TEAM_MEMBER_ATTACHMENT_LINKS_PREDECESSORS).sort()).toEqual(ids.slice(0, -1).sort());
    expect(Object.entries(OLD_TEAM_MEMBER_ATTACHMENT_LINKS_PREDECESSORS).filter(([, kind]) => kind === "prerequisite").map(([id]) => id).sort())
      .toEqual([...OLD_TEAM_MEMBER_ATTACHMENT_LINKS_PREREQUISITES].sort());
    expect(definitions.at(-1)).toMatchObject({ requiredOnStartup: true, executionPolicy: "STARTUP_ONLY" });
    expect(definitions.at(-1)!.holdsBackCapabilities ?? []).toEqual([]);
  });
});
