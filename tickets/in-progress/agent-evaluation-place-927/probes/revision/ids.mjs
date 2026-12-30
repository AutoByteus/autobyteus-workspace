// The existing record readers, pointed at another data folder.
import fs from "node:fs"; import path from "node:path"; const [d, mem] = process.argv.slice(2);
const { AgentMemoryLayout } = await import(d + "/agent-memory/store/agent-memory-layout.js");
const { AgentRunMetadataStore } = await import(d + "/run-history/store/agent-run-metadata-store.js");
const { TeamRunExecutionTreeStore } = await import(d + "/run-history/store/team-run-execution-tree-store.js");
const layout = new AgentMemoryLayout(mem); console.log("roots", ["agent", "agent_team", "agent_org"].map((k) => layout.runRootDirPaths(k).map((p) => path.relative(mem, p))));
const list = (k) => layout.runRootDirPaths(k).flatMap((r) => fs.existsSync(r) ? fs.readdirSync(r).map((id) => [r, id]) : []);
for (const [, id] of list("agent")) { const m = await new AgentRunMetadataStore(mem).readMetadata(id); console.log("agent", m?.runtimeKind, "id", !!m?.platformAgentRunId); }
for (const [r, id] of list("agent_team")) { const t = await new TeamRunExecutionTreeStore().read(path.join(r, id), id); console.log("team", Object.keys(t).join(), t.rootTeam.members.map((m) => [m.launchConfiguration.runtimeKind, !!m.platformAgentRunId])); }
