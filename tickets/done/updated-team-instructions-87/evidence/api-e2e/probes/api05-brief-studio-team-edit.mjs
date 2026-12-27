// API-05: can a user change the writer of Brief Studio's own team, as the team editor saves it? Built server, test data only.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const W = process.argv[2];
const { createSanitizedTestEnvironment, removeOwnedTestRuntime, reserveLoopbackPort, startBuiltTestServer, testRuntimeRoot } =
  await import(path.join(W, "test-support/live-e2e/test-runtime-bootstrap.mjs"));
const runtimeRoot = path.join(testRuntimeRoot, `api05-${process.pid}-${Date.now()}`);
const home = fs.mkdtempSync(path.join(os.tmpdir(), "abt87-api05-"));
let server;
try {
  server = await startBuiltTestServer({ runtimeRoot, port: await reserveLoopbackPort(), timeoutMs: 240_000,
    environment: createSanitizedTestEnvironment({ HOME: home, OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: "http://127.0.0.1:9" }) });
  const gql = async (query, variables = {}) => (await (await fetch(`${server.serverUrl}/graphql`, { method: "POST",
    headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) })).json());
  const imported = await gql("mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }",
    { input: { sourceKind: "LOCAL_PATH", source: path.join(W, "applications/brief-studio/dist/importable-package"), replace: false } });
  console.log("IMPORT", JSON.stringify(imported.errors?.map((e) => e.message) ?? imported.data));
  const fields = "id name revision ownershipScope instructions coordinatorMemberName nodes { memberName ref refScope }";
  const teams = (await gql(`{ agentTeamDefinitions { ${fields} } }`)).data.agentTeamDefinitions;
  const brief = teams.find((team) => team.ownershipScope === "APPLICATION_OWNED" && /brief/i.test(team.name));
  console.log("TEAM", JSON.stringify(brief));
  const update = (input) => gql("mutation($input:UpdateAgentTeamDefinitionInput!){updateAgentTeamDefinition(input:$input){id revision}}", { input });
  const writer = brief.nodes.find((node) => node.memberName === "writer");
  const researcher = brief.nodes.find((node) => node.memberName === "researcher");
  const strip = ({ memberName, ref, refScope }) => ({ memberName, ref, refScope });
  const attempts = {
    "writer given to another agent of the application": { nodes: [strip(researcher), { ...strip(writer), ref: researcher.ref }] },
    "writer removed": { nodes: [strip(researcher)] },
    "instructions changed": { instructions: `${brief.instructions}\nAnother line.` },
  };
  for (const [name, change] of Object.entries(attempts)) {
    const answer = await update({ id: brief.id, expectedRevision: brief.revision, ...change });
    console.log("APPLICATION TEAM,", name, "->", JSON.stringify(answer.errors?.map((e) => e.message) ?? answer.data));
  }
  const after = (await gql(`{ agentTeamDefinitions { ${fields} } }`)).data.agentTeamDefinitions.find((team) => team.id === brief.id);
  console.log("UNCHANGED", after.revision === brief.revision && JSON.stringify(after.nodes) === JSON.stringify(brief.nodes));
  // Control: the same mutation on a team of the user's own is accepted.
  const agent = (await gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name: "api05 agent", role: "assistant", description: "x", instructions: "x", toolNames: [] } })).data.createAgentDefinition.id;
  const nodes = [{ memberName: "lead", ref: agent, refScope: "SHARED" }, { memberName: "writer", ref: agent, refScope: "SHARED" }];
  const own = (await gql("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id revision}}",
    { input: { name: "api05 own", description: "x", instructions: "x", coordinatorMemberName: "lead", nodes } })).data.createAgentTeamDefinition;
  const answer = await update({ id: own.id, expectedRevision: own.revision, nodes: [nodes[0]] });
  console.log("OWN TEAM, writer removed ->", JSON.stringify(answer.errors?.map((e) => e.message) ?? answer.data));
} finally {
  if (server) await server.stop().catch(() => server.child.kill("SIGKILL"));
  await removeOwnedTestRuntime(runtimeRoot);
  fs.rmSync(home, { recursive: true, force: true });
}
