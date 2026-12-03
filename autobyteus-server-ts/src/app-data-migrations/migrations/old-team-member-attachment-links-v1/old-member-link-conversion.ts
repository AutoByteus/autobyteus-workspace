import fs from "node:fs";
import path from "node:path";
import { assertStoredFilename, buildFinalContextFileLocator } from "../../frozen/server/context-files/domain/context-file-owner-types.js";
import type { OldLinkOwnerFolder } from "./old-member-link-folders.js";
import type { TeamTreeMembers } from "./old-member-link-team-tree.js";

/**
 * The one fixed mapping of `20261203_old_team_member_attachment_links_v1` (autobyteus-708 R2-b, AR-003). A Team
 * member's attachment link stored before `20260926_team_context_file_execution_locators_v1`,
 * `/rest/team-runs/{X}/members/{selector}/context-files/{file}`, becomes the link today's server serves for that file.
 * `{X}` proves nothing (it can be a pre-29 Org run or a pre-461 host); the folder holding the trace and the file prove
 * the owner, by kind:
 * - K1, K3: a Team member's folder `…/{team}/{run}/` (a Team of its own, or a Team unit of an Org container). The
 *   selector names exactly one member `{m}` of `{team}`'s tree, by the address forms `20260926` accepts (`/a`, `a`, the
 *   address's last segment), and `{team}/{m}/context_files/{file}` exists under a valid stored name →
 *   `/rest/team-runs/{team}/agent-runs/{m}/context-files/{file}`. Another member's file is allowed: the tree proves it.
 * - K2: a run of its own `memory/agents/{run}/` (a 461 own run, or an Org agent unit). No tree: the file must be in
 *   `{run}/context_files/` → `/rest/runs/{run}/context-files/{file}`.
 * Both targets are `20261119_delegated_run_own_attachment_links`'s forms. Any other reference is unprovable and stays.
 */

/** The bytes every old Team member link contains (the file's pre-check). */
export const OLD_MEMBER_LINK_MARKER = "/members/";
const isOldMemberLink = (link: string): boolean =>
  link.includes("/team-runs/") && link.includes(OLD_MEMBER_LINK_MARKER) && link.includes("/context-files/");
const SOURCE = /^\/rest\/team-runs\/([^/?#]+)\/members\/([^/?#]+)\/context-files\/([^/?#]+)$/;

export type OldLinkConversion =
  | Readonly<{ kind: "not_old" }>
  | Readonly<{ kind: "converted"; target: string }>
  | Readonly<{ kind: "unprovable"; reason: string }>;

const decode = (segment: string): string | null => {
  try { return decodeURIComponent(segment); } catch { return null; }
};

const isFile = (filePath: string): boolean => {
  try { return fs.statSync(filePath).isFile(); } catch { return false; }
};

/** `20260926`'s address forms: the exact address, or (no leading `/`) the address with one, or its last segment. */
const selects = (selector: string, address: string): boolean =>
  address === selector || (!selector.startsWith("/") && (address === `/${selector}` || address.split("/").at(-1) === selector));

/** The conversion of one stored locator string held by a trace in `owner`'s folder; `tree` is its Team's, for K1/K3. */
export const convertOldMemberLink = (link: string, owner: OldLinkOwnerFolder, tree: TeamTreeMembers | null): OldLinkConversion => {
  if (!isOldMemberLink(link)) return { kind: "not_old" };
  const match = SOURCE.exec(link);
  if (!match) return { kind: "unprovable", reason: "not the stored link form (a draft or an absolute URL)" };
  const selector = decode(match[2]!);
  const file = decode(match[3]!);
  if (selector === null || file === null) return { kind: "unprovable", reason: "a segment is not valid URL encoding" };
  try { assertStoredFilename(file); } catch { return { kind: "unprovable", reason: "its file name is not a stored context-file name" }; }
  if (owner.kind === "own_run") {
    if (!isFile(path.join(owner.folder, "context_files", file))) {
      return { kind: "unprovable", reason: "its file is not in this run's own context_files, and no Team tree proves another owner" };
    }
    return { kind: "converted", target: buildFinalContextFileLocator({ kind: "agent_final", runId: owner.runId }, file) };
  }
  if (!tree || tree.kind === "unreadable") return { kind: "unprovable", reason: tree?.reason ?? "no Team tree beside this member" };
  const members = tree.members.filter((member) => selects(selector, member.address));
  if (members.length !== 1) {
    return { kind: "unprovable", reason: members.length ? `${members.length} members of this Team match '${selector}'` : `no member of this Team matches '${selector}'` };
  }
  const member = members[0]!;
  if (!isFile(path.join(owner.teamFolder, member.agentRunId, "context_files", file))) {
    return { kind: "unprovable", reason: `its file is not in member '${member.address}''s context_files` };
  }
  return { kind: "converted", target: buildFinalContextFileLocator({ kind: "team_member_final", teamRunId: owner.teamRunId, agentRunId: member.agentRunId }, file) };
};
