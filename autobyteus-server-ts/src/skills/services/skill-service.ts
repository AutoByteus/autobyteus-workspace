import { GitHubSkillSourceStore } from "../stores/github-skill-source-store.js";
import fs from "node:fs";
import path from "node:path";
import { appConfigProvider } from "../../config/app-config-provider.js";
import { DirectoryTraversal } from "../../file-explorer/directory-traversal.js";
import { TreeNode } from "../../file-explorer/tree-node.js";
import {
  normalizeAgentSkillScope,
  type AgentDefinition,
  type AgentSkillScope,
} from "../../agent-definition/domain/models.js";
import { getProcessExtensionAgentKits } from "../../extensions/agent-kits/extension-agent-kits-process-binding.js";
import type { AgentKitRunKind } from "../../extensions/domain/extension-agent-kit.js";
import { Skill } from "../domain/models.js";
import { DisabledSkillsStore } from "../disabled-skills-store.js";
import { SkillLoader } from "../loader.js";
import {
  inspectGitHubSkillRepository,
} from "./skill-discovery.js";
import { ConfiguredAgentSkillResolver } from "./configured-agent-skill-resolver.js";
import {
  buildSkillCatalog,
  listSkillCatalogSources,
  scanSkillCatalogSource,
  validateIncomingSkills,
  type SkillCatalog,
  type SkillCatalogSource,
} from "./skill-catalog.js";
import { createRuntimeDefaultSkillFolderMatcher } from "./runtime-default-skill-folders.js";
import type {
  InstalledSkillRecord,
  SkillNameIssue,
  SkillNameValidation,
} from "../domain/installed-skill-record.js";
import { SkillNameConflictError } from "../domain/skill-name-conflict-error.js";
import {
  collectResolvedConfiguredSkills,
  type ConfiguredAgentSkillBinding,
} from "../domain/configured-agent-skill-binding.js";

const logger = {
  info: (...args: unknown[]) => console.info(...args),
  warn: (...args: unknown[]) => console.warn(...args),
};

type AppConfigLike = {
  getSkillsDir(): string;
  getAdditionalSkillsDirs(): string[];
  getAdditionalAgentPackageRoots(): string[];
  getAppDataDir(): string;
  getAgentOrgsDir(): string;
  get(key: string, defaultValue?: string): string | undefined;
};

type SkillServiceOptions = {
  config?: AppConfigLike;
  sourceStore?: GitHubSkillSourceStore;
  /** Realpath matcher for runtime default skill folders (tier 4); defaults to the real folders. */
  isRuntimeDefaultSkillFolder?: (directory: string) => boolean;
};

/** An incoming skill source to check before it is committed (REQ-023). */
type IncomingSkillSource = Pick<SkillCatalogSource, "path" | "layout"> & {
  /** Tier 2 for agent packages; added folders get tier 3 or 4 from the runtime default matcher. */
  tier?: SkillCatalogSource["tier"];
  excludedSourcePath?: string;
};

export class SkillService {
  private static instance: SkillService | null = null;

  static getInstance(): SkillService {
    if (!SkillService.instance) {
      SkillService.instance = new SkillService();
    }
    return SkillService.instance;
  }

  readonly config: AppConfigLike;
  readonly skillsDir: string;
  private readonly sourceStore: GitHubSkillSourceStore;
  private readonly loader = new SkillLoader();
  private readonly disabledStore: DisabledSkillsStore;
  private readonly isRuntimeDefaultSkillFolder: (directory: string) => boolean;
  private loggedIssueSignature = "";

  constructor(options: SkillServiceOptions = {}) {
    this.config = options.config ?? appConfigProvider.config;
    this.skillsDir = this.config.getSkillsDir();
    this.sourceStore = options.sourceStore ?? new GitHubSkillSourceStore(this.config.getAppDataDir());
    this.disabledStore = new DisabledSkillsStore(path.join(this.config.getAppDataDir(), "disabled_skills.json"));
    this.isRuntimeDefaultSkillFolder = options.isRuntimeDefaultSkillFolder
      ?? createRuntimeDefaultSkillFolderMatcher();
  }

  private isReadonlyPath(skillPath: string): boolean {
    try {
      fs.accessSync(skillPath, fs.constants.W_OK);
    } catch {
      return true;
    }

    const skillMdPath = path.join(skillPath, "SKILL.md");
    if (fs.existsSync(skillMdPath)) {
      try {
        fs.accessSync(skillMdPath, fs.constants.W_OK);
      } catch {
        return true;
      }
    }

    return false;
  }

  /**
   * Scans every catalog source in precedence order and keeps one copy per name (D-19). The
   * ignored copies are logged whenever the set of issues changes.
   */
  private loadCatalog(): SkillCatalog {
    const dependencies = this.getDiscoveryDependencies();
    const catalog = buildSkillCatalog(
      listSkillCatalogSources(this.config, this.isRuntimeDefaultSkillFolder, this.sourceStore.listActiveSources())
        .flatMap((source) => scanSkillCatalogSource(source, dependencies)),
    );
    for (const record of catalog.records) {
      record.skill.isDisabled = this.disabledStore.isDisabled(record.skill.name);
    }
    this.logSkillNameIssues(catalog.issues);
    return catalog;
  }

  private logSkillNameIssues(issues: readonly SkillNameIssue[]): void {
    const signature = JSON.stringify(issues);
    if (signature === this.loggedIssueSignature) return;
    this.loggedIssueSignature = signature;
    for (const issue of issues) {
      logger.warn(`Skill name '${issue.name}' (${issue.kind}): using '${issue.usedPath}', ignoring ${issue.ignoredPaths.map((ignored) => `'${ignored}'`).join(", ")}.`);
    }
  }

  /**
   * The catalog's source roots (resolved) in precedence order, the order `loadCatalog` keeps one copy per name by.
   * Whoever else picks one entry among sources (the integration catalog, DEC-017) follows the same order.
   */
  listCatalogSourcePaths(): string[] {
    return listSkillCatalogSources(this.config, this.isRuntimeDefaultSkillFolder, this.sourceStore.listActiveSources())
      .map((source) => path.resolve(source.path));
  }

  /** Whether a skill name is disabled (a cheap read of the disabled list, no catalog scan). */
  isSkillDisabled(name: string): boolean {
    return this.disabledStore.isDisabled(name);
  }

  /** The installed skill catalog: exactly one record (the used copy) per name, sorted by name. */
  listInstalledSkillRecords(): InstalledSkillRecord[] {
    return [...this.loadCatalog().records].sort((a, b) => a.skill.name.localeCompare(b.skill.name));
  }

  /** The copies the catalog ignores, for the Skills page banner (REQ-024). */
  listSkillNameIssues(): SkillNameIssue[] {
    return this.loadCatalog().issues;
  }

  /** The used copy of a name. Every name-based operation goes through this (AR-013). */
  resolveCatalogRecord(name: string): InstalledSkillRecord | null {
    return this.loadCatalog().records.find((record) => record.skill.name === name) ?? null;
  }

  listSkills(): Skill[] {
    return this.listInstalledSkillRecords().map((record) => record.skill);
  }

  reloadSkillCatalog(): Skill[] { return this.listSkills(); }

  resolveManagedSkillForMaterialization(sourceId: string, name: string): Skill | null {
    const skill = this.getSkill(name);
    return skill?.managedSource?.sourceId === sourceId ? skill : null;
  }

  inspectGitHubSkillSource(incoming: Pick<IncomingSkillSource, "path" | "excludedSourcePath">) {
    const inspection = inspectGitHubSkillRepository(incoming.path, this.getDiscoveryDependencies());
    this.assertNoIncomingSkillNameConflicts({ ...incoming, layout: "github_repository" });
    return inspection;
  }

  /** The skills a package holds, whether or not the catalog uses its copy of a name. */
  listPackageSkills(packageRoot: string): Skill[] {
    return scanSkillCatalogSource({ path: packageRoot, layout: "definition_root", tier: 2 }, this.getDiscoveryDependencies())
      .map((record) => record.skill);
  }

  countSkillsInSource(directory: string, layout: SkillCatalogSource["layout"]): number {
    try {
      return new Set(scanSkillCatalogSource({ path: directory, layout, tier: 3 }, this.getDiscoveryDependencies())
        .map((record) => record.skill.name)).size;
    } catch { return 0; }
  }

  getSkill(name: string): Skill | null {
    return this.resolveCatalogRecord(name)?.skill ?? null;
  }

  /**
   * Checks an incoming source against the installed skills before the caller commits it
   * (REQ-023). Its own folders are not counted as existing copies, so reloading or updating a
   * package in place only conflicts with other sources.
   */
  validateIncomingSkillNames(incoming: IncomingSkillSource): SkillNameValidation {
    const tier = incoming.tier ?? (this.isRuntimeDefaultSkillFolder(incoming.path) ? 4 : 3);
    const dependencies = this.getDiscoveryDependencies();
    return validateIncomingSkills(
      this.loadCatalog().candidates.filter((record) => !incoming.excludedSourcePath || record.sourcePath !== path.resolve(incoming.excludedSourcePath)),
      scanSkillCatalogSource({ path: incoming.path, layout: incoming.layout, tier }, dependencies),
    );
  }

  /** Throws `SkillNameConflictError` on a duplicate among tiers 1–3; logs tier-4 notices. */
  assertNoIncomingSkillNameConflicts(incoming: IncomingSkillSource): void {
    const validation = this.validateIncomingSkillNames(incoming);
    if (validation.conflicts.length > 0) throw new SkillNameConflictError(validation.conflicts);
    for (const notice of validation.notices) {
      logger.info(`Skill '${notice.name}': '${notice.usedPath}' takes precedence; ignoring the runtime default copy '${notice.ignoredPath}'.`);
    }
  }

  resolveConfiguredSkillsForAgent(agentDefinition: AgentDefinition | null | undefined, run: AgentKitRunKind): Skill[] {
    return collectResolvedConfiguredSkills(
      this.resolveConfiguredSkillBindingsForAgent(agentDefinition, run),
    );
  }

  /**
   * The definition's normalized skill scope. Runtimes derive their workspace skill request
   * strength from this (D-15); they never read `skillScope` themselves.
   */
  resolveSkillScope(agentDefinition: AgentDefinition | null | undefined): AgentSkillScope {
    return normalizeAgentSkillScope(agentDefinition?.skillScope);
  }

  /**
   * Effective skill bindings for a definition in a run of this kind: its own after applying its skill scope, then the
   * skills that kind of run gets from its ticked extensions whose names none of those has.
   */
  resolveConfiguredSkillBindingsForAgent(
    agentDefinition: AgentDefinition | null | undefined, run: AgentKitRunKind,
  ): ConfiguredAgentSkillBinding[] {
    const own = this.resolveOwnSkillBindings(agentDefinition);
    const added = this.loadExtensionSkills(agentDefinition, own, run);
    if (added.length === 0) return own;
    const addedNames = new Set(added.map((skill) => skill.name));
    return [
      // A name of the agent's own that no installed skill answers is the extension's to answer.
      ...own.filter((binding) => binding.kind === "resolved" || !addedNames.has(binding.name)),
      ...added.map((skill) => ({ kind: "resolved" as const, skill })),
    ];
  }

  /**
   * The skills a run of this kind gets from the agent's ticked extensions, in the order ticked, without those whose name
   * one of its own skills or an extension ticked earlier has. None enters the installed skill catalog.
   */
  resolveExtensionSkillsForAgent(agentDefinition: AgentDefinition | null | undefined, run: AgentKitRunKind): Skill[] {
    if (!agentDefinition?.extensionIds.length) return [];
    return this.loadExtensionSkills(agentDefinition, this.resolveOwnSkillBindings(agentDefinition), run);
  }

  private loadExtensionSkills(
    agentDefinition: AgentDefinition | null | undefined, own: readonly ConfiguredAgentSkillBinding[], run: AgentKitRunKind,
  ): Skill[] {
    if (!agentDefinition?.extensionIds.length) return [];
    const holders = new Map(collectResolvedConfiguredSkills([...own]).map((skill) => [skill.name, "a skill of the agent's own"]));
    const skills: Skill[] = [];
    for (const folder of getProcessExtensionAgentKits().skillFoldersFor(agentDefinition.extensionIds, run)) {
      const holder = holders.get(folder.name);
      if (holder) {
        logger.warn(`Skill '${folder.name}' of extension ${folder.extensionId} is left out: ${holder} has that name.`);
        continue;
      }
      try {
        const skill = this.loader.loadSkill(folder.path, true);
        if (skill.name !== folder.name) throw new Error(`SKILL.md declares name '${skill.name}', not its folder's`);
        holders.set(skill.name, `extension ${folder.extensionId}`);
        skills.push(skill);
      } catch (error) {
        logger.warn(`Skill '${folder.name}' of extension ${folder.extensionId} at '${folder.path}' is left out: ${String(error)}`);
      }
    }
    return skills;
  }

  /** The skills the definition itself names or takes by its scope, without those of its extensions. */
  resolveOwnSkillBindings(agentDefinition: AgentDefinition | null | undefined): ConfiguredAgentSkillBinding[] {
    if (!agentDefinition) {
      return [];
    }
    const resolver = this.createConfiguredSkillResolver();
    const records = this.listInstalledSkillRecords();
    if (this.resolveSkillScope(agentDefinition) === "ALL_INSTALLED") {
      return records.filter((record) => !record.skill.isDisabled).map((record) =>
        resolver.bindInstalledRecord(record));
    }
    return resolver.resolveForAgent(agentDefinition, catalogLookup(records));
  }

  /** Whether a definition runs with any skills in a run of this kind, once its skill scope is applied. */
  hasEffectiveSkills(agentDefinition: AgentDefinition | null | undefined, run: AgentKitRunKind): boolean {
    if (!agentDefinition) {
      return false;
    }
    const hasOwn = this.resolveSkillScope(agentDefinition) === "ALL_INSTALLED"
      ? this.listInstalledSkillRecords().some((record) => !record.skill.isDisabled)
      : agentDefinition.skillNames.some((name) => typeof name === "string" && name.trim().length > 0);
    return hasOwn || this.resolveExtensionSkillsForAgent(agentDefinition, run).length > 0;
  }

  private createConfiguredSkillResolver(): ConfiguredAgentSkillResolver {
    return new ConfiguredAgentSkillResolver({
      loader: this.loader,
      isReadonlyPath: this.isReadonlyPath.bind(this),
      isSkillDisabled: this.disabledStore.isDisabled.bind(this.disabledStore),
      logger,
    });
  }

  createSkill(name: string, description: string, content: string): Skill {
    if (!name || !/^[A-Za-z0-9_-]+$/.test(name)) {
      throw new Error(`Invalid skill name: ${name}`);
    }

    const skillPath = path.join(this.skillsDir, name);
    // The name must be free across tiers 1–3, this folder included (REQ-023); a runtime default
    // copy is only shadowed.
    const existing = this.loadCatalog().candidates.find((record) =>
      record.skill.name === name && record.tier !== 4);
    if (existing) {
      throw new SkillNameConflictError([{ name, existingPath: existing.skill.rootPath, incomingPath: skillPath }]);
    }
    if (fs.existsSync(skillPath)) {
      throw new Error(`Skill folder '${skillPath}' already exists`);
    }

    fs.mkdirSync(skillPath, { recursive: true });

    const skillMd = `---\nname: ${name}\ndescription: ${description}\n---\n\n${content}\n`;
    fs.writeFileSync(path.join(skillPath, "SKILL.md"), skillMd, "utf-8");

    return this.loader.loadSkill(skillPath, this.isReadonlyPath(skillPath));
  }

  updateSkill(name: string, description?: string | null, content?: string | null): Skill {
    const skill = this.getSkill(name);
    if (!skill) {
      throw new Error(`Skill '${name}' not found`);
    }

    if (skill.isReadonly) {
      throw new Error(
        `Cannot update skill '${name}': it is from an external source and is read-only`,
      );
    }

    if (description !== undefined || content !== undefined) {
      const newDescription = description ?? skill.description;
      const newContent = content ?? skill.content;
      const skillMd = `---\nname: ${name}\ndescription: ${newDescription}\n---\n\n${newContent}\n`;
      fs.writeFileSync(path.join(skill.rootPath, "SKILL.md"), skillMd, "utf-8");
    }

    return this.getSkill(name)!;
  }

  deleteSkill(name: string): boolean {
    const skill = this.getSkill(name);
    if (!skill) {
      return false;
    }

    if (skill.isReadonly) {
      throw new Error(
        `Cannot delete skill '${name}': it is from an external source and is read-only`,
      );
    }

    fs.rmSync(skill.rootPath, { recursive: true, force: true });
    return true;
  }

  disableSkill(name: string): Skill {
    const skill = this.getSkill(name);
    if (!skill) {
      throw new Error(`Skill '${name}' not found`);
    }

    this.disabledStore.add(name);
    skill.isDisabled = true;
    return skill;
  }

  enableSkill(name: string): Skill {
    const skill = this.getSkill(name);
    if (!skill) {
      throw new Error(`Skill '${name}' not found`);
    }

    this.disabledStore.remove(name);
    skill.isDisabled = false;
    return skill;
  }

  async getSkillFileTree(name: string): Promise<TreeNode> {
    const skill = this.getSkill(name);
    if (!skill) {
      throw new Error(`Skill '${name}' not found`);
    }

    const traversal = new DirectoryTraversal();
    return traversal.buildTree(skill.rootPath);
  }

  uploadFile(skillName: string, relativePath: string, content: Buffer | Uint8Array | string): boolean {
    const skill = this.getSkill(skillName);
    if (!skill) {
      throw new Error(`Skill '${skillName}' not found`);
    }

    const filePath = path.join(skill.rootPath, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });

    const payload = typeof content === "string" ? Buffer.from(content, "utf-8") : Buffer.from(content);
    fs.writeFileSync(filePath, payload);
    return true;
  }

  readFile(skillName: string, relativePath: string): Buffer {
    const skill = this.getSkill(skillName);
    if (!skill) {
      throw new Error(`Skill '${skillName}' not found`);
    }

    const filePath = path.join(skill.rootPath, relativePath);
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${relativePath}`);
    }

    return fs.readFileSync(filePath);
  }

  deleteFile(skillName: string, relativePath: string): boolean {
    const skill = this.getSkill(skillName);
    if (!skill) {
      throw new Error(`Skill '${skillName}' not found`);
    }

    const filePath = path.join(skill.rootPath, relativePath);
    if (!fs.existsSync(filePath)) {
      return false;
    }

    if (fs.statSync(filePath).isDirectory()) {
      fs.rmSync(filePath, { recursive: true, force: true });
    } else {
      fs.unlinkSync(filePath);
    }

    return true;
  }

  private getDiscoveryDependencies() {
    return {
      loader: this.loader,
      isReadonlyPath: this.isReadonlyPath.bind(this),
      logger,
    };
  }
}

const catalogLookup = (records: readonly InstalledSkillRecord[]) => {
  const byName = new Map(records.map((record) => [record.skill.name, record]));
  return (name: string): InstalledSkillRecord | null => byName.get(name) ?? null;
};
