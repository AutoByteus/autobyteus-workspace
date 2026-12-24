// What a paired phone's credential may call and read (autobyteus-782, node access model NA-7), on the real studio server
// with its own data folder, test keys and loopback listeners in place of a provider. The test is the node's owner (the
// launch credential) and one paired phone. Scenarios are named by their ID in docs/design/node_access_model.md.
import "reflect-metadata";
import { createHash, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import http from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import WebSocket from "ws";
import { GitHubAgentPackageInstaller } from "../../../src/agent-packages/installers/github-agent-package-installer.js";
import { ApplicationPackageArchiveInstaller } from "../../../src/application-packages/installers/application-package-archive-installer.js";
import { getManagedBuiltInApplicationPackageRoot } from "../../../src/application-packages/utils/managed-built-in-application-package-root.js";
import { buildApplicationStorageLayout } from "../../../src/application-storage/utils/application-storage-paths.js";
import { composeRemoteFiles } from "../../../src/compositions/remote-files-composition.js";
import { computerListsFolder, computersFolder } from "../../../src/computers/computer-folders.js";
import { appConfigProvider } from "../../../src/config/app-config-provider.js";
import { ContextFileLayout } from "../../../src/context-files/store/context-file-layout.js";
import { configureNodeIdentityCapability } from "../../../src/remote-access/services/node-identity-service.js";
import { MediaStorageService } from "../../../src/services/media-storage-service.js";
import { GitHubSkillSourceStore } from "../../../src/skills/stores/github-skill-source-store.js";
import { InternalWorkspaces } from "../../../src/workspaces/internal-workspaces.js";
import { configureMemorySyncCapability } from "../../../src/memory-sync/shared/memory-sync-capability.js";
import { AdHocTasksLayout } from "../../../src/projects/stores/ad-hoc-tasks-layout.js";
import { ProjectsLayout } from "../../../src/projects/stores/projects-layout.js";
import { cannedStream } from "../helpers/anthropic-stream.js";
import { startStudioE2eRuntimeServer, type StartedStudioE2eRuntimeServer } from "../helpers/studio-runtime-test-server.js";
import { openFixtureKeyrings } from "../helpers/test-keyrings.js";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";

const ANTHROPIC_RING = "provider.anthropic.api-key";
const MODEL = "claude-sonnet-5-5";
const REFUSED = "NODE_ROUTE_NOT_PERMITTED";
const CLOSED_FILE = "NODE_FILE_CLOSED_TO_PHONE";
const CLOSED_MESSAGE = "This file belongs to AutoByteus itself and cannot be opened on a phone.";

type Caller = "owner" | "phone";
type GraphqlAnswer = { data?: Record<string, any> | null; errors?: Array<{ message: string; extensions?: { code?: string } }> };
type ProviderRequest = { method: string; url: string; key: string | undefined };

/** A loopback listener that answers as a provider would and records what each request carried. */
const startProviderStandIn = async () => {
  const requests: ProviderRequest[] = [];
  const server = http.createServer((request, response) => {
    request.resume();
    requests.push({ method: request.method ?? "", url: request.url ?? "", key: request.headers["x-api-key"] as string | undefined });
    response.writeHead(200, { "content-type": "text/event-stream" });
    response.end(cannedStream(MODEL));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return {
    requests,
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    close: () => new Promise<void>((resolve) => { server.closeAllConnections(); server.close(() => resolve()); }),
  };
};

describe("A paired phone's credential (autobyteus-782): only what a phone may do, and no file of AutoByteus itself", () => {
  const storedKey = `sk-782-stored-${randomUUID()}`;
  /** The folder above the data folder, the data folder, and a folder of the user's outside both. */
  let above: string;
  let dataDir: string;
  let outside: string;
  let started: StartedStudioE2eRuntimeServer;
  let closeKeyrings: (() => Promise<void>) | undefined;
  let phone: string;
  let ownerProvider: Awaited<ReturnType<typeof startProviderStandIn>>;
  let otherAddress: Awaited<ReturnType<typeof startProviderStandIn>>;
  const savedEnvironment: Record<string, string | undefined> = {};

  const request = async (as: Caller, method: string, route: string, body?: unknown) => {
    const response = await fetch(new URL(route, started.mainUrl), {
      method,
      headers: {
        authorization: `Bearer ${as === "phone" ? phone : started.ownerCredential}`,
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const text = await response.text();
    let json: any = null;
    try { json = JSON.parse(text); } catch { json = null; }
    return { status: response.status, headers: response.headers, text, json };
  };

  const graphql = async (as: Caller, query: string, variables: Record<string, unknown> = {}): Promise<GraphqlAnswer> =>
    (await request(as, "POST", "/graphql", { query, variables })).json as GraphqlAnswer;

  const ok = async (as: Caller, query: string, variables: Record<string, unknown> = {}): Promise<Record<string, any>> => {
    const answer = await graphql(as, query, variables);
    expect(answer.errors, query).toBeUndefined();
    return answer.data!;
  };

  const codesOf = (answer: GraphqlAnswer) => answer.errors?.map((error) => error.extensions?.code);

  /** Each operation refused for the phone, with the node's refusal code; the answers name the operation on failure. */
  const expectAllRefused = async (operations: ReadonlyArray<readonly [string, Record<string, unknown>?]>) => {
    const answered: Array<{ operation: string; codes: unknown }> = [];
    for (const [operation, variables] of operations) {
      answered.push({ operation, codes: codesOf(await graphql("phone", operation, variables ?? {})) });
    }
    expect(answered).toEqual(operations.map(([operation]) => ({ operation, codes: [REFUSED] })));
  };

  const savedKeys = async () => {
    const answer = await request("owner", "GET", "/rest/vault");
    expect(answer.status).toBe(200);
    return answer.json.keyrings as unknown;
  };

  const createWorkspace = async (as: Caller, rootPath: string): Promise<string> =>
    (await ok(as, "mutation($input: CreateWorkspaceInput!) { createWorkspace(input: $input) { workspaceId } }",
      { input: { rootPath } })).createWorkspace.workspaceId as string;

  const write = async (file: string, content: string) => {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, content);
    return file;
  };

  /** The relative paths of a tree's files, with their contents: what "unchanged" means. */
  const snapshot = async (root: string): Promise<Record<string, string>> => {
    const files: Record<string, string> = {};
    for (const entry of await fs.readdir(root, { withFileTypes: true, recursive: true })) {
      if (!entry.isFile()) continue;
      const file = path.join(entry.parentPath, entry.name);
      files[path.relative(root, file)] = await fs.readFile(file, "utf-8");
    }
    return files;
  };

  beforeAll(async () => {
    for (const name of ["OLLAMA_HOSTS", "LMSTUDIO_HOSTS", "ANTHROPIC_BASE_URL"]) savedEnvironment[name] = process.env[name];
    process.env.OLLAMA_HOSTS = "http://127.0.0.1:9";
    process.env.LMSTUDIO_HOSTS = "http://127.0.0.1:9";
    above = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "pob-")));
    outside = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "pob-outside-")));
    dataDir = path.join(above, "data");
    await write(path.join(dataDir, ".env"), "AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\nAPP_ENV=test\n");
    appConfigProvider.config.setCustomAppDataDir(dataDir);
    // A fresh data folder has nothing to migrate: startup marks both ready (as the other route E2Es do).
    configureNodeIdentityCapability(true);
    configureMemorySyncCapability(true);
    closeKeyrings = await openFixtureKeyrings();
    ownerProvider = await startProviderStandIn();
    otherAddress = await startProviderStandIn();
    started = await startStudioE2eRuntimeServer("127.0.0.1");

    expect((await request("owner", "PUT", "/rest/remote-access/settings", { phoneAccessEnabled: true })).status).toBe(200);
    const session = await request("owner", "POST", "/rest/remote-access/pairing-sessions",
      { connectionWay: "tailscale", serverBaseUrl: "https://desktop.tailnet.ts.net/mobile", serverName: "782 Node" });
    expect(session.status).toBe(201);
    const exchange = await request("owner", "POST", "/rest/remote-access/pairing-exchanges", {
      pairingCode: session.json.payload.pairingCode,
      serverBaseUrl: String(session.json.mobileUrl).split("?", 1)[0],
      deviceName: "782 Phone",
    });
    expect(exchange.status).toBe(201);
    phone = exchange.json.credential as string;
    expect(phone).toMatch(/^mra_/);

    expect((await request("owner", "POST", `/rest/vault/keyrings/${ANTHROPIC_RING}/keys`, { label: "Owner", value: storedKey })).status).toBe(201);
    // The owner's provider address: the only place the stored key may go.
    await ok("owner", "mutation($k: String!, $v: String!) { updateServerSetting(key: $k, value: $v) }",
      { k: "ANTHROPIC_BASE_URL", v: ownerProvider.url });
  }, 120_000);

  afterAll(async () => {
    await started?.fastify.close();
    await closeKeyrings?.();
    await ownerProvider?.close();
    await otherAddress?.close();
    for (const [name, value] of Object.entries(savedEnvironment)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
    await fs.rm(above, { recursive: true, force: true });
    await fs.rm(outside, { recursive: true, force: true });
  });

  it("NAS-86 a phone cannot view or write the Key Vault, over REST or GraphQL; the saved keys stay as the owner left them", async () => {
    const before = await savedKeys();

    for (const [method, route, body] of [
      ["GET", "/rest/vault", undefined],
      ["POST", `/rest/vault/keyrings/${ANTHROPIC_RING}/keys`, { label: "Phone", value: "sk-782-phone" }],
      ["GET", "/rest/vault/sharing", undefined],
    ] as const) {
      const answer = await request("phone", method, route, body);
      expect({ route, method, status: answer.status, code: answer.json?.code }).toEqual({ route, method, status: 403, code: REFUSED });
    }
    const provider = { name: "Phone Provider", baseUrl: otherAddress.url, apiKey: "sk-782-phone" };
    await expectAllRefused([
      ["query { getSecretVaultStatus { health } }"],
      ["query { providerCredentialSettings { __typename } }"],
      ["mutation($input: CustomProviderInputObject!) { createCustomProvider(input: $input) { __typename } }", { input: provider }],
      ["mutation($input: CustomProviderInputObject!) { probeCustomProvider(input: $input) { __typename } }", { input: provider }],
      ['mutation { replaceCustomProviderKey(providerId: "provider_phone", apiKey: "sk-782-phone") { __typename } }'],
      ['mutation { deleteCustomProvider(providerId: "provider_phone") { __typename } }'],
      ['mutation { connectIntegration(id: "none", token: "t") { __typename } }'],
      ["mutation { disconnectGitHub { __typename } }"],
    ]);

    expect(await savedKeys()).toEqual(before);
    // The owner's credential opens the same operations (AC-009).
    expect((await ok("owner", "query { getSecretVaultStatus { health } }")).getSecretVaultStatus.health).toBeTruthy();
    await ok("owner", "mutation { disconnectGitHub { __typename } }");
  });

  it("NAS-94 a phone cannot point the stored provider key at another server; its own run uses the owner's address", async () => {
    const definitionId = (await ok("owner",
      "mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
      { input: { name: "Boundary Agent", role: "assistant", description: "782", instructions: "Answer briefly", toolNames: [], skillNames: [] } }))
      .createAgentDefinition.id as string;

    await expectAllRefused([
      ["mutation($k: String!, $v: String!) { updateServerSetting(key: $k, value: $v) }", { k: "ANTHROPIC_BASE_URL", v: otherAddress.url }],
      ['mutation { deleteServerSetting(key: "ANTHROPIC_BASE_URL") }'],
    ]);

    // What the phone page does to start a run: the model catalog, a prepared run and a message on its stream.
    await ok("phone", 'mutation { ensureProviderModelCatalog(providerId: "ANTHROPIC", runtimeKind: "autobyteus") { __typename } }');
    const prepared = (await ok("phone", "mutation($input: CreateAgentRunInput!) { prepareAgentRun(input: $input) { success message runId } }",
      { input: { agentDefinitionId: definitionId, workspaceRootPath: outside, llmModelIdentifier: MODEL, runtimeKind: "autobyteus", autoExecuteTools: false } }))
      .prepareAgentRun;
    expect(prepared.success, prepared.message).toBe(true);
    const streamUrl = new URL(`/ws/agent/${prepared.runId}`, started.mainUrl);
    streamUrl.protocol = "ws:";
    const socket = new WebSocket(streamUrl, { headers: { authorization: `Bearer ${phone}` } });
    const frames: Array<{ type: string }> = [];
    socket.on("message", (data) => frames.push(JSON.parse(data.toString()) as { type: string }));
    try {
      await vi.waitFor(() => expect(frames.map((frame) => frame.type)).toContain("CONNECTED"), { timeout: 30_000 });
      sendE2eSendMessageCommand(socket, { content: "Hello" });
      await vi.waitFor(() => expect(frames.some((frame) => frame.type === "TURN_COMPLETED" || frame.type === "TURN_FAILED")).toBe(true),
        { timeout: 60_000 });
    } finally {
      socket.close();
    }
    await ok("phone", "mutation($id: String!) { terminateAgentRun(agentRunId: $id) { __typename } }", { id: prepared.runId });

    expect(otherAddress.requests).toEqual([]);
    expect(ownerProvider.requests.filter((entry) => entry.method === "POST").map((entry) => entry.key)).toContain(storedKey);
  }, 120_000);

  it("NAS-94 a phone cannot use any of the six agent runtime operations; the owner reaches each", async () => {
    // An unknown runtime: the owner's call reaches the resolver and is answered there, and nothing is installed,
    // switched or signed in on this machine whoever calls.
    const operations: ReadonlyArray<readonly [string]> = [
      ['mutation { updateAgentRuntime(runtimeKind: "none") }'],
      ['mutation { switchAgentRuntimeChannel(runtimeKind: "none") }'],
      ['mutation { addAgentRuntimeAccount(runtimeKind: "none") { code } }'],
      ['mutation { removeAgentRuntimeAccount(runtimeKind: "none", accountId: "a") { code } }'],
      ['mutation { startAgentRuntimeSignIn(runtimeKind: "none", accountId: "a") { code } }'],
      ['mutation { endAgentRuntimeSignIn(runtimeKind: "none") { code } }'],
    ];
    await expectAllRefused(operations);
    for (const [operation] of operations) {
      expect({ operation, codes: codesOf(await graphql("owner", operation)) }).toEqual({ operation, codes: ["AGENT_RUNTIME_UNKNOWN"] });
    }
  });

  it("NAS-94 a phone writes no file through any workspace, the data folder and the folder above it included", async () => {
    await write(path.join(dataDir, "782-node-state.txt"), "node state\n");
    await write(path.join(outside, "work", "note.txt"), "a note\n");
    const before = { data: await snapshot(path.join(dataDir, "remote-access")), node: await fs.readFile(path.join(dataDir, "782-node-state.txt"), "utf-8") };

    for (const [root, file] of [[dataDir, "782-node-state.txt"], [above, "data/782-node-state.txt"], [outside, "work/note.txt"]] as const) {
      const workspaceId = await createWorkspace("phone", root);
      const at = { w: workspaceId, p: file };
      await expectAllRefused([
        ['mutation($w: String!, $p: String!) { writeFileContent(workspaceId: $w, filePath: $p, content: "phone") }', at],
        ["mutation($w: String!, $p: String!) { deleteFileOrFolder(workspaceId: $w, path: $p) }", at],
        ['mutation($w: String!, $p: String!) { moveFileOrFolder(workspaceId: $w, sourcePath: $p, destinationPath: "moved.txt") }', at],
        ['mutation($w: String!, $p: String!) { renameFileOrFolder(workspaceId: $w, targetPath: $p, newName: "renamed.txt") }', at],
        ['mutation($w: String!) { createFileOrFolder(workspaceId: $w, path: "phone-made.txt", isFile: true) }', { w: workspaceId }],
      ]);
      expect(existsSync(path.join(root, "phone-made.txt"))).toBe(false);
    }
    expect(await snapshot(path.join(dataDir, "remote-access"))).toEqual(before.data);
    expect(await fs.readFile(path.join(dataDir, "782-node-state.txt"), "utf-8")).toBe(before.node);
    expect(await fs.readFile(path.join(outside, "work", "note.txt"), "utf-8")).toBe("a note\n");
    // The owner writes as before (AC-009).
    const workspaceId = await createWorkspace("owner", outside);
    await ok("owner", 'mutation($w: String!) { writeFileContent(workspaceId: $w, filePath: "work/note.txt", content: "owner") }', { w: workspaceId });
    expect(await fs.readFile(path.join(outside, "work", "note.txt"), "utf-8")).toBe("owner");
  });

  it("NAS-94 a phone adds, changes or reads no skill, so no folder becomes reachable as a skill", async () => {
    const source = path.join(outside, "skill-source");
    await write(path.join(source, "boundary-skill", "SKILL.md"), "---\nname: boundary-skill\ndescription: 782\n---\nBody\n");
    await write(path.join(source, "boundary-skill", "notes.txt"), "owner notes\n");
    await write(path.join(dataDir, "SKILL.md"), "---\nname: data-folder\ndescription: 782\n---\nBody\n");

    await expectAllRefused([["mutation($p: String!) { addSkillSource(path: $p) { path } }", { p: dataDir }]]);
    await ok("owner", "mutation($p: String!) { addSkillSource(path: $p) { path } }", { p: source });
    const file = { skillName: "boundary-skill", path: "notes.txt" };
    await expectAllRefused([
      ["query($skillName: String!, $path: String!) { skillFileContent(skillName: $skillName, path: $path) }", file],
      ['mutation($skillName: String!, $path: String!) { uploadSkillFile(skillName: $skillName, path: $path, content: "phone") }', file],
      ["mutation($skillName: String!, $path: String!) { deleteSkillFile(skillName: $skillName, path: $path) }", file],
      ['mutation { createSkill(input: { name: "phone-skill", description: "d", content: "c" }) { name } }'],
      ['mutation { updateSkill(input: { name: "boundary-skill", content: "phone" }) { name } }'],
      ['mutation { deleteSkill(name: "boundary-skill") { success } }'],
      ['mutation { disableSkill(name: "boundary-skill") { name } }'],
      ['mutation { enableSkill(name: "boundary-skill") { name } }'],
      ["mutation { reloadSkillCatalog { __typename } }"],
      ["mutation($p: String!) { removeSkillSource(path: $p) { path } }", { p: source }],
      ['mutation { importGitHubSkillSource(repositoryUrl: "not-a-repository") { __typename } }'],
      ['mutation { checkGitHubSkillSourceUpdates(sourceIds: ["none"]) { __typename } }'],
      ['mutation { updateGitHubSkillSource(sourceId: "none") { __typename } }'],
      ['mutation { removeGitHubSkillSource(sourceId: "none") { __typename } }'],
    ]);
    expect(await fs.readFile(path.join(source, "boundary-skill", "notes.txt"), "utf-8")).toBe("owner notes\n");
    expect((await ok("owner", "query($skillName: String!, $path: String!) { skillFileContent(skillName: $skillName, path: $path) }", file))
      .skillFileContent).toContain("owner notes");
  });

  it("NAS-95 a REST route no phone screen uses is refused to a phone", async () => {
    for (const [method, route] of [
      ["GET", "/rest/media"],
      ["POST", "/rest/upload-file"],
      ["GET", "/rest/projects/project_none/tasks/task_none/context-files/none.txt"],
    ] as const) {
      const answer = await request("phone", method, route);
      expect({ route, status: answer.status, code: answer.json?.code }).toEqual({ route, status: 403, code: REFUSED });
      expect((await request("owner", method, route)).status, route).not.toBe(403);
    }
  });

  it("NAS-96 a phone reads no file of the data folder outside its content folders, through any route or workspace", async () => {
    const closed = await write(path.join(dataDir, "782-closed", "secret-782.txt"), "closed\n");
    await fs.symlink(path.join(dataDir, "782-closed"), path.join(outside, "linked-data"));
    await fs.symlink(dataDir, path.join(above, "other-name"));

    // One file by absolute path: itself, through a link, by another name, in another letter case (the route refuses
    // `..` for everyone).
    const paths = [
      closed,
      path.join(outside, "linked-data", "secret-782.txt"),
      path.join(above, "other-name", "782-closed", "secret-782.txt"),
      ...(existsSync(closed.toUpperCase()) ? [path.join(dataDir, "782-CLOSED", "SECRET-782.TXT")] : []),
    ];
    for (const filePath of paths) {
      const route = `/rest/node-files/content?path=${encodeURIComponent(filePath)}`;
      const answer = await request("phone", "GET", route);
      expect({ filePath, status: answer.status, body: answer.json }).toEqual({
        filePath, status: 403, body: { code: CLOSED_FILE, message: CLOSED_MESSAGE },
      });
      const owner = await request("owner", "GET", route);
      expect({ filePath, status: owner.status }).toEqual({ filePath, status: 200 });
    }

    // Through a workspace: the data folder itself, a folder inside it, the folder above it and a link to it.
    for (const [root, folder] of [
      [dataDir, "782-closed"],
      [path.join(dataDir, "782-closed"), ""],
      [above, "data/782-closed"],
      [path.join(outside, "linked-data"), ""],
    ] as const) {
      const file = folder ? `${folder}/secret-782.txt` : "secret-782.txt";
      const workspaceId = await createWorkspace("phone", root);
      for (const route of [
        `/rest/workspaces/${workspaceId}/content?path=${encodeURIComponent(file)}`,
        `/rest/workspaces/${workspaceId}/static/${file}`,
      ]) {
        const answer = await request("phone", "GET", route);
        expect({ root, route, status: answer.status, code: answer.json?.code }).toEqual({ root, route, status: 403, code: CLOSED_FILE });
        expect((await request("owner", "GET", route)).status, route).toBe(200);
      }
      const variables = { w: workspaceId, p: file, f: folder };
      const content = await graphql("phone", "query($w: String!, $p: String!) { fileContent(workspaceId: $w, filePath: $p) }", variables);
      expect({ root, codes: codesOf(content) }).toEqual({ root, codes: [CLOSED_FILE] });
      const children = (await ok("phone", "query($w: String!, $f: String!) { folderChildren(workspaceId: $w, folderPath: $f) }", variables))
        .folderChildren as string;
      expect({ root, children: JSON.parse(children) }).toEqual({ root, children: { error: CLOSED_MESSAGE } });
      const found = async (as: Caller) => (await ok(as,
        'query($w: String!) { searchFiles(workspaceId: $w, query: "secret-782") }', { w: workspaceId })).searchFiles as string[];
      expect({ root, found: await found("phone") }).toEqual({ root, found: [] });
      expect((await found("owner")).length, root).toBeGreaterThan(0);
      expect((await ok("owner", "query($w: String!, $p: String!) { fileContent(workspaceId: $w, filePath: $p) }", variables))
        .fileContent).toBe("closed\n");
    }

    // With `..` in a workspace path: out of a content folder into a closed one.
    const aboveWorkspace = await createWorkspace("phone", above);
    const dotted = { w: aboveWorkspace, p: "data/memory/../782-closed/secret-782.txt", f: "data/memory/../782-closed" };
    const dottedFile = await request("phone", "GET", `/rest/workspaces/${aboveWorkspace}/content?path=${encodeURIComponent(dotted.p)}`);
    expect({ status: dottedFile.status, code: dottedFile.json?.code }).toEqual({ status: 403, code: CLOSED_FILE });
    expect(codesOf(await graphql("phone", "query($w: String!, $p: String!) { fileContent(workspaceId: $w, filePath: $p) }", dotted)))
      .toEqual([CLOSED_FILE]);
    expect(JSON.parse((await ok("phone", "query($w: String!, $f: String!) { folderChildren(workspaceId: $w, folderPath: $f) }", dotted))
      .folderChildren as string)).toEqual({ error: CLOSED_MESSAGE });

    // The live view of a workspace folder that is closed to the phone does not open.
    const closedWorkspace = await createWorkspace("phone", dataDir);
    const liveViewUrl = new URL(`/ws/file-explorer/${closedWorkspace}`, started.mainUrl);
    liveViewUrl.protocol = "ws:";
    const outcome = await new Promise<{ closed: number | null; messages: number }>((resolve) => {
      const socket = new WebSocket(liveViewUrl, { headers: { authorization: `Bearer ${phone}` } });
      let messages = 0;
      const timer = setTimeout(() => { socket.close(); resolve({ closed: null, messages }); }, 10_000);
      socket.on("message", () => { messages += 1; });
      socket.on("close", (code) => { clearTimeout(timer); resolve({ closed: code, messages }); });
      socket.on("error", () => undefined);
    });
    expect(outcome).toEqual({ closed: 4004, messages: 0 });
  }, 120_000);

  /** Every folder whose files are the owner's content, as the code that owns the folder names it. */
  const contentFolders = async (): Promise<Record<string, string>> => {
    const config = appConfigProvider.config;
    return {
      defaultWorkspace: config.getTempWorkspaceDir(),
      memory: config.getMemoryDir(),
      media: new MediaStorageService().getMediaRoot(),
      downloads: config.getDownloadDir(),
      draftContextFiles: new ContextFileLayout({ appDataDir: dataDir, memoryDir: config.getMemoryDir() }).getDraftRootDirPath(),
      projects: new ProjectsLayout().root,
      adHocTasks: new AdHocTasksLayout().root,
      skills: config.getSkillsDir(),
      skillSources: new GitHubSkillSourceStore(dataDir).root,
      agents: config.getAgentsDir(),
      agentTeams: config.getAgentTeamsDir(),
      agentOrgs: config.getAgentOrgsDir(),
      agentPackages: new GitHubAgentPackageInstaller({ githubClient: {} as never, config }).getManagedRoot(),
      applicationPackages: new ApplicationPackageArchiveInstaller({ dataDir, fetchUrl: fetch }).rootOfListing("acme/todo"),
      builtInApplicationPackages: getManagedBuiltInApplicationPackageRoot(dataDir),
      internalWorkspaces: new InternalWorkspaces().root(),
      computers: await computersFolder(dataDir),
      applicationWorkspace: buildApplicationStorageLayout(config, "app-782", "app-782").workspaceDir,
    };
  };

  /** A received file, where its owner puts it: the composition names the folder nowhere else. */
  const receiveFile = async (content: string): Promise<string> => {
    const bytes = Buffer.from(content);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const { receivedFiles } = composeRemoteFiles({
      appDataDir: dataDir, memoryDir: appConfigProvider.config.getMemoryDir(), channel: () => null,
      fileShares: () => ({}) as never, // a file of its own: no share is asked (autobyteus-834)
      workspaces: { getWorkspaceRootPathForHistory: async () => null } as never,
    });
    expect(await receivedFiles.appendPiece({ sha256, offset: 0, size: bytes.byteLength, bytes })).toMatchObject({ complete: true });
    const entry = (await fs.readdir(dataDir, { withFileTypes: true, recursive: true }))
      .find((found) => found.isFile() && found.name === sha256)!;
    return path.join(entry.parentPath, entry.name);
  };

  it("NAS-97 a phone reads the content folders of the data folder, and no other file beside them", async () => {
    const served: Array<[string, string, string]> = [];
    for (const [name, folder] of Object.entries(await contentFolders())) {
      const content = `content ${name}\n`;
      served.push([name, await write(path.join(folder, "782-content", "file.txt"), content), content]);
    }
    served.push(["receivedFiles", await receiveFile("content received\n"), "content received\n"]);

    const storage = buildApplicationStorageLayout(appConfigProvider.config, "app-782", "app-782");
    const closed: Array<[string, string]> = [];
    for (const [name, file] of [
      ["dataFolderRoot", path.join(dataDir, "782-root.txt")],
      ["environmentFile", path.join(dataDir, ".env")],
      ["database", path.join(appConfigProvider.config.getDbDir(), "782.txt")],
      ["logs", path.join(appConfigProvider.config.getLogsDir(), "782.txt")],
      ["computerLists", path.join(computerListsFolder(dataDir), "782.txt")],
      ["applicationDatabase", path.join(storage.dbDir, "782.txt")],
      ["applicationLogs", path.join(storage.logsDir, "782.txt")],
    ] as const) {
      if (name !== "environmentFile") await write(file, "closed\n");
      closed.push([name, file]);
    }

    const read = async (as: Caller, filePath: string) => request(as, "GET", `/rest/node-files/content?path=${encodeURIComponent(filePath)}`);
    for (const [name, filePath, content] of served) {
      const answer = await read("phone", filePath);
      expect({ name, status: answer.status, text: answer.text }).toEqual({ name, status: 200, text: content });
    }
    for (const [name, filePath] of closed) {
      const answer = await read("phone", filePath);
      expect({ name, status: answer.status, code: answer.json?.code }).toEqual({ name, status: 403, code: CLOSED_FILE });
      expect((await read("owner", filePath)).status, name).toBe(200);
    }
  }, 120_000);
});
