import fs from "node:fs";
import path from "node:path";
import { assertStoredFilename, buildFinalContextFileLocator } from "../../frozen/server/context-files/domain/context-file-owner-types.js";
import type { OldLinkOwnerFolder } from "./old-member-link-folders.js";
import type { OwnRunKind } from "./old-member-link-run-kind.js";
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
 * - K4 (SR-006): a run of its own `memory/agents/{run}/` whose trace holds its own Team-route link
 *   `/rest/team-runs/{X}/agent-runs/{run}/context-files/{file}`, which `20260926` wrote while the run was in its Team's
 *   folder before `20261017_task_agent_own_run_v1` moved it out (today's server serves that route only for a run of the
 *   Team's tree). The proof is K2's: the file must be in `{run}/context_files/` → `/rest/runs/{run}/context-files/{file}`.
 *   `{X}` proves nothing; a Team-route link naming another run is that run's and is not read.
 * - K5 (DEL-O05, SR-007): an Org member's delegated run, a run of its own whose `run_metadata.json` has `delegatedFrom`
 *   and no `containedIn`, holding its own Org-route link `/rest/agent-org-runs/{X}/agent-runs/{run}/context-files/{file}`
 *   (the v1.5.12 web stored it for an Org agent the user messaged; today's Org route does not serve a delegated run).
 *   K2's proof → `/rest/runs/{run}/context-files/{file}`. Never an Org agent unit (`containedIn`): that form is the one
 *   today's app writes and serves for it. A run whose metadata is missing or unreadable is left, and named. A Team unit's
 *   member stays in its Team's folder, where its Org-route link is served: a Team member's trace is never read for this.
 * Both targets are `20261119_delegated_run_own_attachment_links`'s forms. Any other reference is unprovable and stays.
 */

const OLD_MEMBER_LINK_MARKER = "/members/";
const TEAM_ROUTE_MARKER = "/agent-runs/";
/** The byte pre-check of a trace in `owner`'s folder: a file without these bytes holds no link this migration converts. */
export const mayHoldConvertibleLink = (bytes: Buffer, owner: OldLinkOwnerFolder): boolean =>
  bytes.includes(OLD_MEMBER_LINK_MARKER) || (owner.kind === "own_run" && bytes.includes(TEAM_ROUTE_MARKER));
const isOldMemberLink = (link: string): boolean =>
  link.includes("/team-runs/") && link.includes(OLD_MEMBER_LINK_MARKER) && link.includes("/context-files/");
const SOURCE = /^\/rest\/team-runs\/([^/?#]+)\/members\/([^/?#]+)\/context-files\/([^/?#]+)$/;
/** A Team's route (K4) and an Org's route (K5) to one of its runs' files. */
const TEAM_ROUTE = /^\/rest\/team-runs\/[^/?#]+\/agent-runs\/([^/?#]+)\/context-files\/([^/?#]+)$/;
const ORG_ROUTE = /^\/rest\/agent-org-runs\/[^/?#]+\/agent-runs\/([^/?#]+)\/context-files\/([^/?#]+)$/;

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

/** K2's proof and target: the file in the run's own `context_files` → the run's own link. */
const ownRunLink = (owner: Extract<OldLinkOwnerFolder, { kind: "own_run" }>, file: string): OldLinkConversion => {
  try { assertStoredFilename(file); } catch { return { kind: "unprovable", reason: "its file name is not a stored context-file name" }; }
  if (!isFile(path.join(owner.folder, "context_files", file))) {
    return { kind: "unprovable", reason: "its file is not in this run's own context_files, and no Team tree proves another owner" };
  }
  return { kind: "converted", target: buildFinalContextFileLocator({ kind: "agent_final", runId: owner.runId }, file) };
};

/**
 * K4: the run's own Team-route link, in a run of its own. K5: the run's own Org-route link, in a delegated run only
 * (`runKind`, read once per run when a link needs it). Any other link is not this migration's.
 */
const convertOwnCollaborationRouteLink = (link: string, owner: Extract<OldLinkOwnerFolder, { kind: "own_run" }>,
  runKind: () => OwnRunKind): OldLinkConversion => {
  const team = TEAM_ROUTE.exec(link);
  const org = team ? null : ORG_ROUTE.exec(link);
  const match = team ?? org;
  if (!match || decode(match[1]!) !== owner.runId) return { kind: "not_old" };
  if (org) {
    const kind = runKind();
    if (kind.kind === "not_delegated") return { kind: "not_old" };
    if (kind.kind === "unreadable") return { kind: "unprovable", reason: kind.reason };
  }
  const file = decode(match[2]!);
  if (file === null) return { kind: "unprovable", reason: "a segment is not valid URL encoding" };
  return ownRunLink(owner, file);
};

/**
 * The conversion of one stored locator string held by a trace in `owner`'s folder; `tree` is its Team's, for K1/K3;
 * `runKind` tells what a run of its own is, for K5.
 */
export const convertOldMemberLink = (link: string, owner: OldLinkOwnerFolder, tree: TeamTreeMembers | null,
  runKind: () => OwnRunKind): OldLinkConversion => {
  if (!isOldMemberLink(link)) return owner.kind === "own_run" ? convertOwnCollaborationRouteLink(link, owner, runKind) : { kind: "not_old" };
  const match = SOURCE.exec(link);
  if (!match) return { kind: "unprovable", reason: "not the stored link form (a draft or an absolute URL)" };
  const selector = decode(match[2]!);
  const file = decode(match[3]!);
  if (selector === null || file === null) return { kind: "unprovable", reason: "a segment is not valid URL encoding" };
  if (owner.kind === "own_run") return ownRunLink(owner, file);
  try { assertStoredFilename(file); } catch { return { kind: "unprovable", reason: "its file name is not a stored context-file name" }; }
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
