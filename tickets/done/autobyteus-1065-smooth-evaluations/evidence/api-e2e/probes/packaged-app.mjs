// E2E-02: the desktop app built from the ticket's worktree, run as an isolated instance.
// Through the window: an Org-only package is imported in Settings, listed, and its Org is started and answers.
// Through the evaluator's tools: the start tool's new answer (appVersion, agentPackages, orgs, answerFile), its refusal of
// a folder with no package folder, a script run against the answer file, and the stop. A stand-in model; no paid calls.
// usage: node packaged-app.mjs <controlPort> <serverPort> <skill scripts folder> <screenshot folder>
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { openWindow } from "./app-window.mjs";
import { startStandIn } from "./stand-in.mjs";

const [controlPort, serverPort, scripts, shots] = process.argv.slice(2);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failed = 0;
const check = (name, ok) => { if (!ok) failed += 1; console.log(`${ok ? "PASS" : "FAIL"} ${name}`); };

const window = await openWindow(Number(controlPort));
const server = `http://127.0.0.1:${serverPort}`;
const gql = async (query, variables = {}) => {
  const answer = await window.evaluate(`(async () => (await fetch(${JSON.stringify(`${server}/graphql`)}, { method: "POST", headers: { "content-type": "application/json" }, body: ${JSON.stringify(JSON.stringify({ query, variables }))} })).json())()`);
  if (answer.errors) throw new Error(JSON.stringify(answer.errors).slice(0, 600));
  return answer.data;
};
/** Runs a step in the window, with the helpers a person's actions need. */
const inWindow = (body) => window.evaluate(`(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const shown = (selector) => [...document.querySelectorAll(selector)].filter((e) => e.offsetParent);
  const text = (e) => e.innerText.replace(/\\s+/g, " ").trim();
  const until = async (find) => { for (let i = 0; i < 150; i++) { const found = find(); if (found) return found; await sleep(100); } throw new Error("not on screen: " + find); };
  const type = (field, value) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), "value").set.call(field, value); field.dispatchEvent(new Event("input", { bubbles: true })); };
  ${body}
})()`);
const shot = async (name) => {
  const { result } = await window.call("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(shots, name), Buffer.from(result.data, "base64"));
};

const stand = await startStandIn();
const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "app1065-")));
const write = (file, content) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content); };
const orgOnly = path.join(root, "writing-package");
const org = path.join(orgOnly, "agent-orgs", "writing-org");
write(path.join(org, "org.md"), "---\nname: Writing Org\ndescription: Org of the test.\n---\n\nWrite.\n");
write(path.join(org, "org-config.json"), JSON.stringify({ handoffs: [], avatarUrl: null, defaultLaunchConfig: null,
  members: [{ memberName: "writer", ref: "agent-org-owned-agent:writing-org:writer", refType: "agent", refScope: "org_local" }] }));
write(path.join(org, "agents", "writer", "agent.md"), "---\nname: Org Writer\ndescription: Org Writer of the test.\ncategory: test\n---\nYou do short test orders.\n");
write(path.join(org, "agents", "writer", "agent-config.json"), JSON.stringify({ toolNames: [] }));
const noPackage = path.join(root, "notes-only");
write(path.join(noPackage, "readme.md"), "no package folder here\n");

try {
  await gql("mutation($i:CustomProviderInputObject!){createCustomProvider(input:$i){__typename}}", { i: { name: "Stand-in A", baseUrl: stand.baseUrl, apiKey: "invented-test-key" } });
  const snapshots = async () => (await gql('{providerModelCatalogSnapshots(runtimeKind:"autobyteus"){ownerProvider{id name} llmModels{modelIdentifier}}}')).providerModelCatalogSnapshots;
  let provider = (await snapshots()).find((one) => one.ownerProvider.name === "Stand-in A");
  if (!provider.llmModels.length) {
    await gql('mutation($p:String!){ensureProviderModelCatalog(providerId:$p,runtimeKind:"autobyteus"){__typename}}', { p: provider.ownerProvider.id });
    provider = (await snapshots()).find((one) => one.ownerProvider.name === "Stand-in A");
  }
  const modelId = provider.llmModels[0].modelIdentifier;

  console.log("\n## P1 Settings: import a package that has only agent-orgs/");
  console.log(`package folders: ${fs.readdirSync(orgOnly).join(", ")}`);
  const packages = await inWindow(`
    location.hash = "#/settings?section=agent-packages";
    type(await until(() => document.querySelector('[data-testid="agent-package-source-input"]')), ${JSON.stringify(orgOnly)});
    await sleep(300);
    document.querySelector('[data-testid="agent-package-import-button"]').click();
    await until(() => document.querySelector('[data-testid="agent-packages-success"]'));
    await sleep(1000);
    return document.querySelector('[data-testid="agent-packages-manager"]').innerText;`);
  console.log(packages);
  check("the screen says imported and lists the package", packages.includes("Agent package imported.") && packages.includes("writing-package\n"));
  // The app's data folder is a path of this Mac; it is replaced in the window before the picture is taken.
  await inWindow(`for (const e of document.querySelectorAll('[data-testid="agent-packages-manager"] *')) if (!e.children.length && /\\/T\\/autobyteus-/.test(e.textContent)) e.textContent = "<app data folder>"; else if (!e.children.length && e.textContent.includes("app1065-")) e.textContent = "<test folder>/writing-package";`);
  await shot("E2E-02-settings-import.png");

  console.log("\n## P2 Agent Orgs: listed, started from the window, answers");
  const listed = await inWindow(`location.hash = "#/agent-orgs"; await until(() => document.body.innerText.includes("Writing Org")); return shown("button").filter((b) => text(b) === "Run").length;`);
  check("the Org is listed with its Run button", listed >= 1);
  await inWindow(`
    shown("button").find((b) => text(b) === "Run").click();
    (await until(() => shown('button[aria-label^="Model:"]')[0])).click();
    (await until(() => shown("button,li,[role=option],[role=menuitem]").find((e) => /^AutoByteus \\d+$/.test(text(e))))).click();
    await sleep(1000);
    (await until(() => shown("button,li,[role=option],[role=menuitem]").filter((e) => /model-a/.test(text(e))).at(-1))).click();
    await until(() => shown('button[aria-label^="Model: model-a"]')[0]);
    (await until(() => shown('button[aria-label="Run"]').at(-1))).click();
    (await until(() => shown("button").find((b) => (b.getAttribute("aria-label") || "").startsWith("writer,")))).click();
    await sleep(1500);
    const box = await until(() => shown("textarea").at(-1));
    type(box, "hello from the window");
    await sleep(300);
    box.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true }));
    await until(() => document.body.innerText.includes("answer to hello from the window"));
    await sleep(2000);`);
  await shot("E2E-02-org-answer.png");
  check("the Org run started from the window answers", await inWindow(`return document.body.innerText.includes("answer to hello from the window");`));

  console.log("\n## P3 the start tool's answer");
  const evaluator = (await gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}", { input: {
    name: "Evaluator", role: "assistant", description: "Test", instructions: "Do what is asked.", toolNames: ["start_evaluation_instance", "stop_evaluation_instance"] } })).createAgentDefinition.id;
  const evaluatorRun = (await gql("mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}", { i: {
    agentDefinitionId: evaluator, runtimeKind: "autobyteus", llmModelIdentifier: modelId, autoExecuteTools: true, workspaceRootPath: root } })).createAgentRun;
  if (!evaluatorRun.success) throw new Error(evaluatorRun.message);
  const order = async (content) => {
    const before = stand.toolResults.length;
    const id = `test-${randomUUID()}`;
    await window.evaluate(`new Promise((resolve, reject) => { const socket = new WebSocket(${JSON.stringify(`${server.replace("http", "ws")}/ws/agent/${evaluatorRun.runId}`)});
      globalThis.__socket = socket;
      socket.onerror = () => reject(new Error("no socket"));
      socket.onmessage = ({ data }) => { if (JSON.parse(data).type === "CONNECTED") { socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { content: ${JSON.stringify(content)}, context_file_paths: [], image_urls: [], message_id: ${JSON.stringify(id)}, dedupe_key: ${JSON.stringify(id)} } })); resolve(true); } };
    })`);
    for (let waited = 0; stand.toolResults.length === before; waited += 200) {
      if (waited > 150_000) throw new Error(`no tool result for ${content}`);
      await sleep(200);
    }
    await window.evaluate("globalThis.__socket.close()");
    return stand.toolResults[before];
  };
  const answer = JSON.parse(await order(`START ${orgOnly}`));
  console.log(JSON.stringify(answer, null, 1));
  const folder = path.dirname(answer.credentialFile);
  const fileText = fs.readFileSync(answer.answerFile, "utf8");
  const fileAnswer = JSON.parse(fileText);
  const differing = [...new Set([...Object.keys(answer), ...Object.keys(fileAnswer)])].filter((key) => JSON.stringify(answer[key]) !== JSON.stringify(fileAnswer[key]));
  console.log(`keys that differ between the answer and the file: ${differing.map((key) => `${key}: answer ${JSON.stringify(answer[key])}, file ${JSON.stringify(fileAnswer[key])}`).join("; ") || "none"}`);
  check("answerFile is owner-only", (fs.statSync(answer.answerFile).mode & 0o777) === 0o600);
  check("its JSON equals the answer, empty lists aside", differing.every((key) => answer[key] === undefined && Array.isArray(fileAnswer[key]) && !fileAnswer[key].length));
  check("no key or credential in the file", !fileText.includes("invented-test-key") && !fileText.includes(fs.readFileSync(answer.credentialFile, "utf8").trim()) && !/sk-|own_|Bearer /.test(fileText));
  check("appVersion is the packaged app's release", answer.appVersion === "1.5.24-beta.3");
  check("agentPackages has the package folder", JSON.stringify(answer.agentPackages) === JSON.stringify([orgOnly]));
  check("orgs lists the Org with its ID", answer.orgs?.[0]?.id === "writing-org");

  console.log("\n## P4 a folder with no package folder");
  const node = /autobyteus-evaluation-(.+)-ei_[0-9a-f]+$/.exec(folder)[1];
  const instancesOfThisNode = () => fs.readdirSync(fs.realpathSync(os.tmpdir())).filter((name) => name.startsWith(`autobyteus-evaluation-${node}-`)).sort();
  const before = instancesOfThisNode();
  const refusal = await order(`START ${noPackage}`);
  console.log(refusal.slice(0, 500));
  check("refused as an invalid package, naming the folder", refusal.includes("EVALUATION_INSTANCE_PACKAGE_INVALID") && refusal.includes(noPackage));
  check("nothing is made", JSON.stringify(instancesOfThisNode()) === JSON.stringify(before));

  console.log("\n## P5 a script run against the answer file");
  const ran = await new Promise((resolve) => {
    const child = spawn(answer.nodeJsProgram, [path.join(scripts, "instance.mjs"), "run", "--instance", answer.answerFile, "--org", "writing-org", "--to", "/writer",
      "--runtime", "autobyteus", "--model", modelId, "--text", "org job"], { cwd: root, env: { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR } });
    let out = "";
    child.stdout.on("data", (chunk) => { out += chunk; });
    child.stderr.on("data", (chunk) => { out += chunk; });
    child.on("close", (exit) => resolve({ out, exit }));
  });
  console.log(`${ran.out.trimEnd()}\n[exit ${ran.exit}]`);
  check("the script names the app's version and the Org answers", ran.exit === 0 && ran.out.startsWith("AutoByteus 1.5.24-beta.3\n") && ran.out.includes("answer to org job"));

  console.log("\n## P6 stop");
  console.log((await order(`STOP ${answer.instanceId}`)).slice(0, 200));
  await sleep(2_000);
  check("the answer file and the instance folder are gone", !fs.existsSync(answer.answerFile) && !fs.existsSync(folder));
} catch (error) {
  failed += 1;
  console.log(`FAIL the case stopped: ${error.stack}`);
} finally {
  fs.rmSync(root, { recursive: true, force: true });
  stand.close();
  window.close();
}
console.log(`\n${failed ? `${failed} FAILED` : "all checks passed"}`);
process.exit(failed ? 1 : 0);
