import "reflect-metadata";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FileAgentDefinitionProvider } from "../../../src/agent-definition/providers/file-agent-definition-provider.js";
import { FileAgentTeamDefinitionProvider } from "../../../src/agent-team-definition/providers/file-agent-team-definition-provider.js";
import { createDiskDefinitionServices } from "../../helpers/agent-package-definitions-test-support.js";
import { buildTeamLocalAgentDefinitionId } from "../../../src/agent-team-definition/utils/team-local-definition-id.js";
import type { AppConfig } from "../../../src/config/app-config.js";
import type { ApplicationBundleService } from "../../../src/application-bundles/services/application-bundle-service.js";
import {
  BUILT_IN_APPLICATION_PACKAGE_ID,
  FileApplicationBundleProvider,
} from "../../../src/application-bundles/providers/file-application-bundle-provider.js";
import {
  buildCanonicalApplicationId,
  buildCanonicalApplicationOwnedTeamId,
} from "../../../src/application-bundles/utils/application-bundle-identity.js";

const writeFile = async (filePath: string, content: string): Promise<void> => {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content, "utf-8");
};

describe("FileApplicationBundleProvider", () => {
  let tempRoot: string;
  let appRoot: string;
  let appDataRoot: string;
  let builtInRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-app-bundles-"));
    appRoot = path.join(tempRoot, "app-root");
    appDataRoot = path.join(tempRoot, "app-data");
    builtInRoot = path.join(appDataRoot, "application-packages", "platform");
    await fs.mkdir(appRoot, { recursive: true });
    await fs.mkdir(builtInRoot, { recursive: true });
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  const buildProvider = (options?: {
    additionalRootPaths?: string[];
    registryRecords?: Array<{ packageId: string; rootPath: string }>;
  }) => {
    const provider = new FileApplicationBundleProvider(
      {
        getAppRootDir: () => appRoot,
      } as never,
      {
        getBuiltInRootPath: () => builtInRoot,
        listAdditionalRootPaths: () => options?.additionalRootPaths ?? [],
      } as never,
      {
        listPackageRecords: async () => options?.registryRecords ?? [],
      } as never,
    );
    const registryByRootPath = new Map(
      (options?.registryRecords ?? []).map((record) => [path.resolve(record.rootPath), record]),
    );
    const seenRootPaths = new Set<string>();
    const packageEntries = [
      {
        packageId: BUILT_IN_APPLICATION_PACKAGE_ID,
        displayName: 'Platform Applications',
        packageRootPath: builtInRoot,
        sourceKind: 'BUILT_IN' as const,
        source: appRoot,
        applicationCount: 0,
        isPlatformOwned: true,
        isRemovable: false,
        managedInstallPath: builtInRoot,
        bundledSourceRootPath: appRoot,
      },
    ];
    seenRootPaths.add(path.resolve(builtInRoot));

    for (const additionalRootPath of options?.additionalRootPaths ?? []) {
      const resolvedRootPath = path.resolve(additionalRootPath);
      if (seenRootPaths.has(resolvedRootPath)) {
        continue;
      }
      seenRootPaths.add(resolvedRootPath);
      const record = registryByRootPath.get(resolvedRootPath);
      packageEntries.push({
        packageId: record?.packageId ?? `application-local:${encodeURIComponent(resolvedRootPath)}`,
        displayName: path.basename(resolvedRootPath) || resolvedRootPath,
        packageRootPath: resolvedRootPath,
        sourceKind: record ? 'LISTING' as const : 'LOCAL_PATH' as const,
        source: resolvedRootPath,
        applicationCount: 0,
        isPlatformOwned: false,
        isRemovable: true,
        managedInstallPath: null,
        bundledSourceRootPath: null,
      });
    }

    return {
      listBundles: () => provider.listBundles({
        packages: packageEntries,
        diagnostics: [],
        refreshedAt: new Date().toISOString(),
      }),
      getCatalogSnapshot: () => provider.getCatalogSnapshot({
        packages: packageEntries,
        diagnostics: [],
        refreshedAt: new Date().toISOString(),
      }),
      validatePackageRoot: provider.validatePackageRoot.bind(provider),
      buildApplicationOwnedAgentSources: provider.buildApplicationOwnedAgentSources.bind(provider),
      buildApplicationOwnedTeamSources: provider.buildApplicationOwnedTeamSources.bind(provider),
    };
  };

  const writeBundle = async (
    packageRootPath: string = builtInRoot,
    options?: {
      localApplicationId?: string;
      teamMemberRef?: string;
      teamDefaultLaunchConfig?: Record<string, unknown> | null;
      manifestOverrides?: Record<string, unknown>;
    },
  ): Promise<void> => {
    const localApplicationId = options?.localApplicationId ?? "sample-app";
    const teamMemberRef = options?.teamMemberRef ?? "sample-agent";
    const bundleRoot = path.join(packageRootPath, "applications", localApplicationId);

    await writeFile(
      path.join(bundleRoot, "application.json"),
      JSON.stringify(
        {
          manifestVersion: "5",
          id: localApplicationId,
          name: "Sample App",
          description: "Sample description",
          ui: {
            entryHtml: "ui/index.html",
            frontendSdkContractVersion: "7",
          },
          backend: {
            bundleManifest: "backend/bundle.json",
          },
          executionResourceSlots: [
            {
              slotKey: "draftingTeam",
              defaultExecutionResourceRef: {
                source: "bundle",
                kind: "AGENT_TEAM",
                localId: "sample-team",
              },
            },
          ],
          ...(options?.manifestOverrides ?? {}),
        },
        null,
        2,
      ),
    );
    await writeFile(
      path.join(bundleRoot, "ui", "index.html"),
      "<!doctype html><html><body>ok</body></html>\n",
    );
    await writeFile(
      path.join(bundleRoot, "backend", "bundle.json"),
      JSON.stringify(
        {
          contractVersion: "1",
          entryModule: "backend/dist/entry.mjs",
          moduleFormat: "esm",
          distribution: "self-contained",
          targetRuntime: { engine: "node", semver: ">=22 <23" },
          sdkCompatibility: {
            backendDefinitionContractVersion: "7",
            frontendSdkContractVersion: "7",
          },
          supportedExposures: {
            queries: true,
            commands: true,
            routes: true,
            graphql: true,
            notifications: true,
            eventHandlers: true,
            webSockets: false,
          },
          migrationsDir: "backend/migrations",
          assetsDir: "backend/assets",
        },
        null,
        2,
      ),
    );
    await writeFile(
      path.join(bundleRoot, "backend", "dist", "entry.mjs"),
      "export default { definitionContractVersion: '7' }\n",
    );
    await fs.mkdir(path.join(bundleRoot, "backend", "migrations"), { recursive: true });
    await fs.mkdir(path.join(bundleRoot, "backend", "assets"), { recursive: true });
    await writeFile(
      path.join(bundleRoot, "agent-teams", "sample-team", "team.md"),
      [
        "---",
        "name: Sample Team",
        "description: Sample team",
        "category: Demo",
        "---",
        "",
        "Coordinate the bundled sample agent.",
      ].join("\n"),
    );
    await writeFile(
      path.join(bundleRoot, "agent-teams", "sample-team", "agents", "sample-agent", "agent.md"),
      [
        "---",
        "name: Sample Agent",
        "description: Sample agent",
        "category: Demo",
        "role: Helper",
        "---",
        "",
        "Help the bundled application.",
      ].join("\n"),
    );
    await writeFile(
      path.join(bundleRoot, "agent-teams", "sample-team", "agents", "sample-agent", "agent-config.json"),
      JSON.stringify({ defaultLaunchConfig: { runtimeKind: "autobyteus" } }, null, 2),
    );
    await writeFile(
      path.join(bundleRoot, "agent-teams", "sample-team", "team-config.json"),
      JSON.stringify(
        {
          coordinatorMemberName: "lead",
          defaultLaunchConfig: options?.teamDefaultLaunchConfig ?? {
            runtimeKind: "autobyteus",
            llmModelIdentifier: null,
            llmConfig: null,
          },
          members: [
            {
              memberName: "lead",
              ref: teamMemberRef,
              refScope: "team_local",
            },
          ],
          handoffs: [],
          avatarUrl: null,
        },
        null,
        2,
      ),
    );
  };


  it.each(["omitted", "null", "supplied", "agent-non-string"])("reads %s avatars via real application discovery, providers and scoped admission", async mode => {
    await writeBundle();
    const applicationRoot = path.join(builtInRoot, "applications", "sample-app");
    const teamFile = path.join(applicationRoot, "agent-teams", "sample-team", "team-config.json");
    const localAgentFile = path.join(applicationRoot, "agent-teams", "sample-team", "agents", "sample-agent", "agent-config.json");
    const directAgentFile = path.join(applicationRoot, "agents", "direct", "agent-config.json");
    const image = "https://example.test/avatar.svg";
    const agentConfig = mode === "omitted" ? {} : { avatarUrl: mode === "agent-non-string" ? 42 : mode === "null" ? null : image };
    const teamConfig = JSON.parse(await fs.readFile(teamFile, "utf8"));
    if (mode === "omitted") delete teamConfig.avatarUrl;
    else teamConfig.avatarUrl = mode === "supplied" ? image : null;
    await writeFile(teamFile, JSON.stringify(teamConfig));
    await writeFile(localAgentFile, JSON.stringify(agentConfig));
    await writeFile(directAgentFile, JSON.stringify(agentConfig));
    await writeFile(path.join(applicationRoot, "agents", "direct", "agent.md"), "---\nname: Direct\ndescription: Test\n---\n\nExact instructions.\n");
    const files = [teamFile, localAgentFile, directAgentFile];
    const before = await Promise.all(files.map(file => fs.readFile(file)));
    const bundleProvider = buildProvider();
    const snapshot = await bundleProvider.getCatalogSnapshot();
    expect(snapshot.diagnostics).toEqual([]);
    const [bundle] = await bundleProvider.listBundles();
    expect(bundle).toBeDefined();
    const agentSources = bundleProvider.buildApplicationOwnedAgentSources(bundle!);
    const teamSources = bundleProvider.buildApplicationOwnedTeamSources(bundle!);
    expect(agentSources).toHaveLength(1); expect(teamSources).toHaveLength(1);
    const appSources = {
      getApplicationOwnedAgentSourceById: async (id: string) => agentSources.find(source => source.definitionId === id) ?? null,
      getApplicationOwnedTeamSourceById: async (id: string) => teamSources.find(source => source.definitionId === id) ?? null,
    } as unknown as ApplicationBundleService;
    const config = {
      getAgentsDir: () => path.join(appDataRoot, "agents"), getAgentTeamsDir: () => path.join(appDataRoot, "agent-teams"),
      getAgentOrgsDir: () => path.join(appDataRoot, "agent-orgs"), getAdditionalAgentPackageRoots: () => [],
    } as AppConfig;
    const agents = new FileAgentDefinitionProvider({ appConfig: config, applicationBundleService: appSources });
    const teams = new FileAgentTeamDefinitionProvider({ appConfig: config, applicationBundleService: appSources });
    const agentId = agentSources[0]!.definitionId, teamId = teamSources[0]!.definitionId;
    const localId = buildTeamLocalAgentDefinitionId(teamId, "sample-agent");
    const expectedAvatar = mode === "supplied" ? image : null;
    // Agent and Team as application-owned Org placements; parent itself omits avatar.
    await writeFile(path.join(config.getAgentOrgsDir(), "app-org", "org.md"), "---\nname: App Org\ndescription: Test\n---\n\nExact instructions.\n");
    await writeFile(path.join(config.getAgentOrgsDir(), "app-org", "org-config.json"), JSON.stringify({
      members: [
        { memberName: "direct", ref: agentId, refType: "agent", refScope: "application_owned" },
        { memberName: "team", ref: teamId, refType: "agent_team", refScope: "application_owned" },
      ], handoffs: [], defaultLaunchConfig: null,
    }));
    const services = createDiskDefinitionServices(config, {
      ...appSources,
      listApplicationOwnedAgentSources: async () => agentSources,
      listApplicationOwnedTeamSources: async () => teamSources,
    });
    const admission = services.admission;
    for (let reload = 0; reload < 2; reload++) {
      expect(await agents.getById(agentId)).toMatchObject({ id: agentId, avatarUrl: expectedAvatar, ownershipScope: "application_owned" });
      expect(await agents.getById(localId)).toMatchObject({ id: localId, avatarUrl: expectedAvatar, ownershipScope: "team_local", ownerTeamId: teamId });
      expect(await teams.getById(teamId)).toMatchObject({ id: teamId, avatarUrl: expectedAvatar, ownershipScope: "application_owned" });
      expect((await admission.requireAvailable("agent_team", teamId)).status).toBe("available");
      expect((await admission.requireAvailable("agent_org", "app-org")).status).toBe("available");
      expect(await bundleProvider.getCatalogSnapshot()).toMatchObject({ diagnostics: [] });
    }
    for (let i = 0; i < files.length; i++) expect(await fs.readFile(files[i]!)).toEqual(before[i]);

    // Malformed present Team image still fails actual application resource admission.
    await writeFile(teamFile, JSON.stringify({ ...teamConfig, avatarUrl: 42 }));
    expect((await bundleProvider.getCatalogSnapshot()).diagnostics.length).toBeGreaterThan(0);
    await expect(teams.getById(teamId)).rejects.toThrow(/avatarUrl/);
    await expect(admission.requireAvailable("agent_team", teamId)).rejects.toThrow(/avatarUrl/);
    services.close();
  });

  it("reads the ticked extensions of an application's own agent and of its team's member (autobyteus-961)", async () => {
    await writeBundle();
    const applicationRoot = path.join(builtInRoot, "applications", "sample-app");
    await writeFile(path.join(applicationRoot, "agent-teams", "sample-team", "agents", "sample-agent", "agent-config.json"),
      JSON.stringify({ extensionIds: ["computer-engine", "desktop-control"] }));
    await writeFile(path.join(applicationRoot, "agents", "direct", "agent.md"), "---\nname: Direct\ndescription: Test\n---\n\nExact instructions.\n");
    await writeFile(path.join(applicationRoot, "agents", "direct", "agent-config.json"), JSON.stringify({ extensionIds: ["computer-engine"] }));
    const bundleProvider = buildProvider();
    const [bundle] = await bundleProvider.listBundles();
    const agentSources = bundleProvider.buildApplicationOwnedAgentSources(bundle!);
    const teamSources = bundleProvider.buildApplicationOwnedTeamSources(bundle!);
    const agents = new FileAgentDefinitionProvider({
      appConfig: {
        getAgentsDir: () => path.join(appDataRoot, "agents"), getAgentTeamsDir: () => path.join(appDataRoot, "agent-teams"),
        getAgentOrgsDir: () => path.join(appDataRoot, "agent-orgs"), getAdditionalAgentPackageRoots: () => [],
      } as unknown as AppConfig,
      applicationBundleService: {
        getApplicationOwnedAgentSourceById: async (id: string) => agentSources.find(source => source.definitionId === id) ?? null,
        getApplicationOwnedTeamSourceById: async (id: string) => teamSources.find(source => source.definitionId === id) ?? null,
      } as unknown as ApplicationBundleService,
    });

    expect(await agents.getById(agentSources[0]!.definitionId))
      .toMatchObject({ ownershipScope: "application_owned", extensionIds: ["computer-engine"] });
    expect(await agents.getById(buildTeamLocalAgentDefinitionId(teamSources[0]!.definitionId, "sample-agent")))
      .toMatchObject({ ownershipScope: "team_local", extensionIds: ["computer-engine", "desktop-control"] });
  });

  it("treats an empty managed built-in application root as a valid steady state", async () => {
    const provider = buildProvider();

    await expect(provider.listBundles()).resolves.toEqual([]);
    await expect(provider.getCatalogSnapshot()).resolves.toMatchObject({
      applications: [],
      diagnostics: [],
    });
  });

  it("lists valid bundles from the managed built-in application root with manifest execution resource slots", async () => {
    await writeBundle();
    const provider = buildProvider();

    const bundles = await provider.listBundles();

    expect(bundles).toHaveLength(1);
    expect(bundles[0]).toMatchObject({
      id: buildCanonicalApplicationId(BUILT_IN_APPLICATION_PACKAGE_ID, "sample-app"),
      localApplicationId: "sample-app",
      packageId: BUILT_IN_APPLICATION_PACKAGE_ID,
      executionResourceSlots: [
        {
          slotKey: "draftingTeam",
          defaultExecutionResourceRef: {
            source: "bundle",
            kind: "AGENT_TEAM",
            localId: "sample-team",
          },
        },
      ],
      localAgentIds: [],
      localTeamIds: ["sample-team"],
      backend: {
        entryModuleRelativePath: "backend/dist/entry.mjs",
        manifestRelativePath: "backend/bundle.json",
      },
    });

    const [bundle] = bundles;
    expect(provider.buildApplicationOwnedAgentSources(bundle!)).toEqual([]);
    expect(provider.buildApplicationOwnedTeamSources(bundle!)).toEqual([
      expect.objectContaining({
        definitionId: buildCanonicalApplicationOwnedTeamId(
          BUILT_IN_APPLICATION_PACKAGE_ID,
          "sample-app",
          "sample-team",
        ),
        applicationId: bundle!.id,
      }),
    ]);
  });

  it("surfaces retired frontend SDK compatibility versions as diagnostics", async () => {
    const retiredFrontendSdkVersion = String(Number("1") + 1);
    await writeBundle(builtInRoot, {
      manifestOverrides: {
        ui: {
          entryHtml: "ui/index.html",
          frontendSdkContractVersion: retiredFrontendSdkVersion,
        },
      },
    });

    const snapshot = await buildProvider().getCatalogSnapshot();

    expect(snapshot.applications).toHaveLength(0);
    expect(snapshot.diagnostics).toHaveLength(1);
    expect(snapshot.diagnostics[0]?.message).toContain(
      `Unsupported ui.frontendSdkContractVersion '${retiredFrontendSdkVersion}'.`,
    );
  });

  it("surfaces retired backend bundle frontend SDK compatibility versions as diagnostics", async () => {
    const retiredFrontendSdkVersion = String(Number("1") + 1);
    await writeBundle();
    await writeFile(
      path.join(builtInRoot, "applications", "sample-app", "backend", "bundle.json"),
      JSON.stringify(
        {
          contractVersion: "1",
          entryModule: "backend/dist/entry.mjs",
          moduleFormat: "esm",
          distribution: "self-contained",
          targetRuntime: { engine: "node", semver: ">=22 <23" },
          sdkCompatibility: {
            backendDefinitionContractVersion: "7",
            frontendSdkContractVersion: retiredFrontendSdkVersion,
          },
          supportedExposures: {
            queries: true,
            commands: true,
            routes: true,
            graphql: true,
            notifications: true,
            eventHandlers: true,
            webSockets: false,
          },
        },
        null,
        2,
      ),
    );

    const snapshot = await buildProvider().getCatalogSnapshot();

    expect(snapshot.applications).toHaveLength(0);
    expect(snapshot.diagnostics).toHaveLength(1);
    expect(snapshot.diagnostics[0]?.message).toContain(
      `Unsupported frontendSdkContractVersion '${retiredFrontendSdkVersion}'.`,
    );
  });

  it("rejects an explicit v3 backend-definition compatibility fixture during discovery", async () => {
    await writeBundle();
    const backendManifestPath = path.join(
      builtInRoot,
      "applications",
      "sample-app",
      "backend",
      "bundle.json",
    );
    const manifest = JSON.parse(await fs.readFile(backendManifestPath, "utf8"));
    manifest.sdkCompatibility.backendDefinitionContractVersion = "3";
    await writeFile(backendManifestPath, JSON.stringify(manifest, null, 2));

    const snapshot = await buildProvider().getCatalogSnapshot();

    expect(snapshot.applications).toHaveLength(0);
    expect(snapshot.diagnostics).toHaveLength(1);
    expect(snapshot.diagnostics[0]?.message).toContain(
      "Unsupported backendDefinitionContractVersion '3'.",
    );
  });

  it("surfaces malformed manifests as diagnostics instead of crashing discovery", async () => {
    await writeBundle();
    await writeFile(
      path.join(builtInRoot, "applications", "broken-app", "application.json"),
      JSON.stringify(
        {
          manifestVersion: "5",
          id: "broken-app",
          name: "Broken App",
          ui: {
            entryHtml: "ui/index.html",
            frontendSdkContractVersion: "7",
          },
          backend: {
            bundleManifest: "backend/bundle.json",
          },
          executionResourceSlots: [
            {
              slotKey: "broken slot key",
              defaultExecutionResourceRef: { source: "bundle", kind: "AGENT_TEAM", localId: "sample-team" },
            },
          ],
        },
        null,
        2,
      ),
    );

    const snapshot = await buildProvider().getCatalogSnapshot();

    expect(snapshot.applications).toHaveLength(1);
    expect(snapshot.diagnostics).toHaveLength(1);
    expect(snapshot.diagnostics[0]).toMatchObject({
      localApplicationId: "broken-app",
    });
    expect(snapshot.diagnostics[0]?.message).toContain("slotKey");
  });

  it("keeps the declared configuration fields on the bundle in declared order (autobyteus-37)", async () => {
    await writeBundle(builtInRoot, {
      manifestOverrides: {
        configurationFields: [
          { key: "disclosureName", label: "Your name", kind: "text", required: true, maxLength: 80 },
          { key: "draftTone", label: "Draft tone", kind: "choice", default: "friendly", options: [{ value: "friendly", label: "Friendly" }] },
          { key: "tavilyApiKey", label: "Tavily API key", kind: "secret" },
        ],
      },
    });

    const [bundle] = await buildProvider().listBundles();

    expect(bundle?.configurationFields.map((field) => [field.key, field.kind])).toEqual([
      ["disclosureName", "text"], ["draftTone", "choice"], ["tavilyApiKey", "secret"],
    ]);
  });

  it("gives an application without configuration fields an empty list", async () => {
    await writeBundle();
    const [bundle] = await buildProvider().listBundles();
    expect(bundle?.configurationFields).toEqual([]);
  });

  it.each([
    ["a secret with a default", [{ key: "apiKey", label: "API key", kind: "secret", default: "sk-in-package" }], "secret field cannot have a default"],
    ["a duplicate key", [{ key: "a", label: "A", kind: "text" }, { key: "a", label: "A", kind: "text" }], "duplicate key 'a'"],
    ["empty options", [{ key: "c", label: "C", kind: "choice", options: [] }], "options must not be empty"],
    ["a default that fails its validation", [{ key: "n", label: "N", kind: "number", min: 1, default: 0 }], "default does not satisfy"],
    ["an unknown kind", [{ key: "x", label: "X", kind: "file" }], "kind is unsupported"],
  ])("quarantines an application that declares %s, naming the field", async (_name, configurationFields, message) => {
    await writeBundle(builtInRoot, { manifestOverrides: { configurationFields } });

    const snapshot = await buildProvider().getCatalogSnapshot();

    expect(snapshot.applications).toHaveLength(0);
    expect(snapshot.diagnostics).toHaveLength(1);
    expect(snapshot.diagnostics[0]?.message).toContain(message);
  });

  it("keeps the required extensions on the bundle in declared order, and none when not declared (autobyteus-72)", async () => {
    await writeBundle(builtInRoot, { manifestOverrides: { requiredExtensions: ["voice-input", "computer-engine"] } });
    expect((await buildProvider().listBundles())[0]?.requiredExtensions).toEqual(["voice-input", "computer-engine"]);

    await writeBundle();
    expect((await buildProvider().listBundles())[0]?.requiredExtensions).toEqual([]);
  });

  it.each([
    ["not an array", "computer-engine", "requiredExtensions must be an array of extension ids."],
    ["an entry that is not a non-empty text", [7], "requiredExtensions[0] must be an extension id."],
    ["the same id twice", ["computer-engine", "computer-engine"], "requiredExtensions contains duplicate id 'computer-engine'."],
  ])("quarantines an application whose requiredExtensions is %s, naming the field (autobyteus-72)", async (_name, requiredExtensions, message) => {
    await writeBundle(builtInRoot, { manifestOverrides: { requiredExtensions } });

    const snapshot = await buildProvider().getCatalogSnapshot();

    expect(snapshot.applications).toHaveLength(0);
    expect(snapshot.diagnostics).toHaveLength(1);
    expect(snapshot.diagnostics[0]?.message).toContain(message);
  });

  it("keeps the name and description in other languages on the bundle, and null when there are none (autobyteus-1001)", async () => {
    const translations = { "zh-CN": { name: "花园规划", description: "规划你的花圃。" }, fr: { name: "Jardin" } };
    await writeBundle(builtInRoot, { manifestOverrides: { name: "Garden Planner", translations } });
    expect((await buildProvider().listBundles())[0]).toMatchObject({ name: "Garden Planner", translations });

    for (const none of [null, {}]) {
      await writeBundle(builtInRoot, { manifestOverrides: { translations: none } });
      expect((await buildProvider().listBundles())[0]?.translations).toBeNull();
    }
    await writeBundle();
    expect((await buildProvider().listBundles())[0]?.translations).toBeNull();
  });

  it.each([
    ["not an object", ["花园规划"], "translations must be an object of languages."],
    ["a tag not in its canonical form", { "zh-cn": { name: "花园规划" } }, "translations has the key 'zh-cn': use the language tag 'zh-CN'."],
    ["a key that is no language tag", { zh_CN: { name: "花园规划" } }, "translations has the key 'zh_CN': use a language tag such as 'zh-CN'."],
    ["an empty key", { "": { name: "花园规划" } }, "translations has the key '': use a language tag such as 'zh-CN'."],
    ["a language without a text", { "zh-CN": {} }, "translations.zh-CN must have a name or a description."],
    ["an unknown key", { "zh-CN": { nmae: "花园规划" } }, "translations.zh-CN contains unsupported key 'nmae'."],
    ["an empty text", { "zh-CN": { name: " " } }, "translations.zh-CN.name must be a non-empty text."],
    ["a value that is not a text", { "zh-CN": { description: 7 } }, "translations.zh-CN.description must be a non-empty text."],
  ])("refuses an application whose translations have %s, naming the language and field, and keeps its own name (autobyteus-1001)", async (_name, translations, message) => {
    await writeBundle(builtInRoot, { manifestOverrides: { translations } });

    const snapshot = await buildProvider().getCatalogSnapshot();

    expect(snapshot.applications).toHaveLength(0);
    expect(snapshot.diagnostics).toEqual([
      expect.objectContaining({ message, refusal: "INVALID", name: "Sample App", translations: null }),
    ]);
  });

  it("surfaces legacy top-level resourceSlots as diagnostics instead of silently dropping slots", async () => {
    await writeBundle(builtInRoot, {
      manifestOverrides: {
        executionResourceSlots: undefined,
        resourceSlots: [
          {
            slotKey: "draftingTeam",
            name: "Drafting Team",
            allowedResourceKinds: ["AGENT_TEAM"],
            defaultResourceRef: {
              owner: "bundle",
              kind: "AGENT_TEAM",
              localId: "sample-team",
            },
          },
        ],
      },
    });

    const snapshot = await buildProvider().getCatalogSnapshot();

    expect(snapshot.applications).toHaveLength(0);
    expect(snapshot.diagnostics).toHaveLength(1);
    expect(snapshot.diagnostics[0]?.message).toContain(
      "application manifest.resourceSlots is no longer supported",
    );
  });

  it("reads an entry written in the older shape, ignoring keys that no longer have a meaning (AC-016)", async () => {
    // Lead Radar-shaped entry: published packages are frozen and still carry these keys.
    await writeBundle(builtInRoot, {
      manifestOverrides: {
        executionResourceSlots: [
          {
            slotKey: "draftingTeam",
            name: "Drafting Team",
            description: "Writes the drafts.",
            required: false,
            allowedExecutionResourceKinds: ["AGENT_TEAM"],
            allowedExecutionResourceSources: ["bundle", "shared"],
            allowedResourceKinds: ["AGENT_TEAM"],
            defaultResourceRef: { owner: "bundle", kind: "AGENT_TEAM", localId: "sample-team" },
            supportedLaunchConfig: { AGENT_TEAM: { runtimeKind: true, llmModelIdentifier: true } },
            defaultExecutionResourceRef: { source: "bundle", kind: "AGENT_TEAM", localId: "sample-team" },
          },
        ],
      },
    });

    const snapshot = await buildProvider().getCatalogSnapshot();

    expect(snapshot.diagnostics).toEqual([]);
    expect(snapshot.applications).toHaveLength(1);
    expect((await buildProvider().listBundles())[0]?.executionResourceSlots).toEqual([
      {
        slotKey: "draftingTeam",
        defaultExecutionResourceRef: { source: "bundle", kind: "AGENT_TEAM", localId: "sample-team" },
      },
    ]);
  });

  it.each([
    {
      name: "a missing default",
      slot: { slotKey: "draftingTeam", allowedExecutionResourceKinds: ["AGENT_TEAM"] },
      expectedMessage:
        "executionResourceSlots[0].defaultExecutionResourceRef must name the application's own agent or team (source \"bundle\").",
    },
    {
      name: "a shared default",
      slot: {
        slotKey: "draftingTeam",
        defaultExecutionResourceRef: { source: "shared", kind: "AGENT_TEAM", definitionId: "shared-team" },
      },
      expectedMessage:
        "executionResourceSlots[0].defaultExecutionResourceRef must name the application's own agent or team (source \"bundle\").",
    },
    {
      name: "a legacy owner key inside the default",
      slot: {
        slotKey: "draftingTeam",
        defaultExecutionResourceRef: { owner: "bundle", source: "bundle", kind: "AGENT_TEAM", localId: "sample-team" },
      },
      expectedMessage: "executionResourceSlots[0].defaultExecutionResourceRef contains unsupported key 'owner'.",
    },
  ])("quarantines an entry with $name", async ({ slot, expectedMessage }) => {
    await writeBundle(builtInRoot, { manifestOverrides: { executionResourceSlots: [slot] } });

    const snapshot = await buildProvider().getCatalogSnapshot();

    expect(snapshot.applications).toHaveLength(0);
    expect(snapshot.diagnostics).toHaveLength(1);
    expect(snapshot.diagnostics[0]?.message).toContain(expectedMessage);
  });

  it("fails package validation when a discovered resource-slot default does not resolve", async () => {
    await writeBundle(builtInRoot, {
      manifestOverrides: {
        executionResourceSlots: [
          {
            slotKey: "draftingTeam",
            defaultExecutionResourceRef: {
              source: "bundle",
              kind: "AGENT_TEAM",
              localId: "missing-team",
            },
          },
        ],
      },
    });
    const provider = buildProvider();

    await expect(
      provider.validatePackageRoot(builtInRoot, BUILT_IN_APPLICATION_PACKAGE_ID),
    ).rejects.toThrow("does not resolve to a discovered bundle-owned agent_team");
  });

  it.each(["missing", "null", "valid"])("uses tolerant Team resource reading for %s defaults without changing package bytes", async mode => {
    await writeBundle();
    const file = path.join(builtInRoot, "applications/sample-app/agent-teams/sample-team/team-config.json");
    const input = JSON.parse(await fs.readFile(file, "utf8"));
    input.schemaVersion = "unused metadata";
    input.members = input.members.map((member: object) => ({ ...member, refType: "agent", extra: { opaque: true } }));
    if (mode === "missing") delete input.defaultLaunchConfig;
    if (mode === "null") input.defaultLaunchConfig = null;
    if (mode === "valid") input.defaultLaunchConfig = { runtimeKind: "autobyteus", llmModelIdentifier: "model", llmConfig: { nested: [true] }, metadata: true };
    await fs.writeFile(file, JSON.stringify(input));
    const before = await fs.readFile(file);
    await expect(buildProvider().validatePackageRoot(builtInRoot, BUILT_IN_APPLICATION_PACKAGE_ID)).resolves.toBeUndefined();
    expect((await buildProvider().getCatalogSnapshot()).applications).toHaveLength(1);
    expect(await fs.readFile(file)).toEqual(before);
    input.defaultLaunchConfig = { runtimeKind: false };
    await fs.writeFile(file, JSON.stringify(input));
    await expect(buildProvider().validatePackageRoot(builtInRoot, BUILT_IN_APPLICATION_PACKAGE_ID)).rejects.toThrow();
  });

  it("rejects bundles whose application-owned team references a missing local agent", async () => {
    await writeBundle(builtInRoot, { teamMemberRef: "missing-agent" });
    const provider = buildProvider();

    await expect(provider.validatePackageRoot(builtInRoot, BUILT_IN_APPLICATION_PACKAGE_ID)).rejects.toThrow(
      "references unavailable local Agent",
    );
  });

  it("ignores nested packaging mirrors under a discovered package root", async () => {
    await writeBundle();
    const nestedMirrorRoot = path.join(
      builtInRoot,
      "applications",
      "sample-app",
      "dist",
      "importable-package",
      "applications",
      "sample-app",
    );
    await writeFile(
      path.join(nestedMirrorRoot, "application.json"),
      JSON.stringify(
        {
          manifestVersion: "5",
          id: "sample-app",
          name: "Nested Mirror",
          ui: {
            entryHtml: "ui/index.html",
            frontendSdkContractVersion: "7",
          },
          backend: {
            bundleManifest: "backend/bundle.json",
          },
        },
        null,
        2,
      ),
    );

    const provider = buildProvider();
    const bundles = await provider.listBundles();

    expect(bundles).toHaveLength(1);
    expect(bundles[0]?.localApplicationId).toBe("sample-app");
  });

  it("preserves built-in application ids when the same root path is also configured as an additional package root", async () => {
    await writeBundle();
    const provider = buildProvider({
      additionalRootPaths: [builtInRoot],
      registryRecords: [
        {
          packageId: "github:example/override",
          rootPath: builtInRoot,
        },
      ],
    });

    const bundles = await provider.listBundles();

    expect(bundles).toHaveLength(1);
    expect(bundles[0]).toMatchObject({
      packageId: BUILT_IN_APPLICATION_PACKAGE_ID,
      id: buildCanonicalApplicationId(BUILT_IN_APPLICATION_PACKAGE_ID, "sample-app"),
      applicationRootPath: path.join(builtInRoot, "applications", "sample-app"),
    });
  });
  describe("refusal kind and name of a refused application (autobyteus-816, Data Contract A)", () => {
    it("keeps the valid translations of an application refused for another reason (autobyteus-1001)", async () => {
      const translations = { "zh-CN": { name: "花园规划" } };
      await writeBundle(builtInRoot, { manifestOverrides: { manifestVersion: "4", translations } });

      const snapshot = await buildProvider().getCatalogSnapshot();

      expect(snapshot.diagnostics).toEqual([
        expect.objectContaining({ refusal: "MADE_FOR_OLDER_AUTOBYTEUS", name: "Sample App", translations }),
      ]);
    });

    const backendManifestPath = () => path.join(builtInRoot, "applications", "sample-app", "backend", "bundle.json");
    const rewriteBackendManifest = async (change: (manifest: Record<string, any>) => void): Promise<void> => {
      const manifest = JSON.parse(await fs.readFile(backendManifestPath(), "utf8"));
      change(manifest);
      await writeFile(backendManifestPath(), JSON.stringify(manifest, null, 2));
    };

    it.each([
      ["an older manifestVersion", { manifestVersion: "4" }, "MADE_FOR_OLDER_AUTOBYTEUS"],
      ["a newer manifestVersion", { manifestVersion: "6" }, "NEEDS_NEWER_AUTOBYTEUS"],
      ["an older ui.frontendSdkContractVersion (Lead Radar 1.1.0)", { ui: { entryHtml: "ui/index.html", frontendSdkContractVersion: "6" } }, "MADE_FOR_OLDER_AUTOBYTEUS"],
      ["a newer ui.frontendSdkContractVersion", { ui: { entryHtml: "ui/index.html", frontendSdkContractVersion: "8" } }, "NEEDS_NEWER_AUTOBYTEUS"],
      ["a ui.frontendSdkContractVersion that is not a number", { ui: { entryHtml: "ui/index.html", frontendSdkContractVersion: "seven" } }, "INVALID"],
      ["an invalid slot key", { executionResourceSlots: [{ slotKey: "broken slot key", defaultExecutionResourceRef: { source: "bundle", kind: "AGENT_TEAM", localId: "sample-team" } }] }, "INVALID"],
    ])("classifies %s", async (_case, manifestOverrides, refusal) => {
      await writeBundle(builtInRoot, { manifestOverrides });

      const snapshot = await buildProvider().getCatalogSnapshot();

      expect(snapshot.applications).toHaveLength(0);
      expect(snapshot.diagnostics).toEqual([
        expect.objectContaining({ localApplicationId: "sample-app", refusal, name: "Sample App" }),
      ]);
    });

    it.each([
      ["an older backend bundle contractVersion", (manifest: Record<string, any>) => { manifest.contractVersion = "0"; }, "MADE_FOR_OLDER_AUTOBYTEUS"],
      ["a newer backendDefinitionContractVersion", (manifest: Record<string, any>) => { manifest.sdkCompatibility.backendDefinitionContractVersion = "8"; }, "NEEDS_NEWER_AUTOBYTEUS"],
      ["an older backend frontendSdkContractVersion", (manifest: Record<string, any>) => { manifest.sdkCompatibility.frontendSdkContractVersion = "6"; }, "MADE_FOR_OLDER_AUTOBYTEUS"],
      ["a backend module format the node does not run", (manifest: Record<string, any>) => { manifest.moduleFormat = "cjs"; }, "INVALID"],
    ])("classifies %s in the backend manifest", async (_case, change, refusal) => {
      await writeBundle();
      await rewriteBackendManifest(change);

      const snapshot = await buildProvider().getCatalogSnapshot();

      expect(snapshot.diagnostics).toEqual([
        expect.objectContaining({ localApplicationId: "sample-app", refusal, name: "Sample App" }),
      ]);
    });

    it("keeps the manifest name of an application refused after its files parsed (unresolved team member)", async () => {
      await writeBundle(builtInRoot, { teamMemberRef: "missing-agent" });

      const snapshot = await buildProvider().getCatalogSnapshot();

      expect(snapshot.diagnostics).toEqual([
        expect.objectContaining({ localApplicationId: "sample-app", refusal: "INVALID", name: "Sample App" }),
      ]);
    });

    it.each([
      ["application.json that is not JSON", "{ not json"],
      ["a name that is blank", JSON.stringify({ manifestVersion: "4", id: "sample-app", name: "  " })],
      ["a name that is not a string", JSON.stringify({ manifestVersion: "4", id: "sample-app", name: 7 })],
      ["a JSON array", "[]"],
    ])("gives no name for %s", async (_case, content) => {
      await writeBundle();
      await writeFile(path.join(builtInRoot, "applications", "sample-app", "application.json"), content);

      const snapshot = await buildProvider().getCatalogSnapshot();

      expect(snapshot.diagnostics).toEqual([
        expect.objectContaining({ localApplicationId: "sample-app", name: null, translations: null }),
      ]);
    });
  });
});
