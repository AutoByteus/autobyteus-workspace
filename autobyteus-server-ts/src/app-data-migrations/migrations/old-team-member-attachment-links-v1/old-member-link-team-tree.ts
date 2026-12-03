import fs from "node:fs/promises";
import path from "node:path";

/**
 * A frozen reader of a Team run's members (autobyteus-708 R2-b): the agents a `team_run_execution_tree.json` lists in
 * `rootTeam.members[]` and `rootTeam.formerMembers[]`, each by its `address` and `agentRunId`. It reads only these
 * fields, so any tree that carries them is read: today's tree (autobyteus-461 and later) and a Team unit of an Org
 * container (autobyteus-29). A tree it cannot read proves no member.
 */
export type TeamTreeMember = Readonly<{ address: string; agentRunId: string }>;
export type TeamTreeMembers =
  | Readonly<{ kind: "members"; members: readonly TeamTreeMember[] }>
  | Readonly<{ kind: "unreadable"; reason: string }>;

export const TEAM_RUN_EXECUTION_TREE_FILE = "team_run_execution_tree.json";

const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);

const membersOf = (value: unknown, field: string): TeamTreeMember[] => {
  if (!Array.isArray(value)) throw new Error(`${field} is not a list`);
  return value.map((member, index) => {
    if (!isRecord(member) || typeof member.address !== "string" || typeof member.agentRunId !== "string"
      || !member.address || !member.agentRunId) {
      throw new Error(`${field}[${index}] has no address and agentRunId`);
    }
    return Object.freeze({ address: member.address, agentRunId: member.agentRunId });
  });
};

export const readTeamTreeMembers = async (teamFolder: string): Promise<TeamTreeMembers> => {
  let text: string;
  try {
    text = await fs.readFile(path.join(teamFolder, TEAM_RUN_EXECUTION_TREE_FILE), "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { kind: "unreadable", reason: "no Team tree beside this member" };
    throw error;
  }
  try {
    const tree: unknown = JSON.parse(text);
    if (!isRecord(tree) || !isRecord(tree.rootTeam)) throw new Error("no rootTeam");
    const members = membersOf(tree.rootTeam.members, "rootTeam.members");
    const former = tree.rootTeam.formerMembers === undefined ? [] : membersOf(tree.rootTeam.formerMembers, "rootTeam.formerMembers");
    return { kind: "members", members: Object.freeze([...members, ...former]) };
  } catch (error) {
    return { kind: "unreadable", reason: `its Team tree cannot be read (${error instanceof Error ? error.message : String(error)})` };
  }
};
