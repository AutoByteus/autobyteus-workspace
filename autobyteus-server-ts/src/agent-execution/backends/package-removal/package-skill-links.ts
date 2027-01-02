import path from "node:path";
import { appConfigProvider } from "../../../config/app-config-provider.js";
import { processFileShares } from "../../../file-shares/file-shares.js";
import { SkillService } from "../../../skills/services/skill-service.js";
import { getWorkspaceManager } from "../../../workspaces/workspace-manager.js";
import { CLAUDE_WORKSPACE_SKILL_MATERIALIZATION_PROFILE } from "../claude/claude-workspace-skill-materializer.js";
import { CODEX_WORKSPACE_SKILL_MATERIALIZATION_PROFILE } from "../codex/codex-workspace-skill-materializer.js";
import { DEEPSEEK_HARNESS_WORKSPACE_SKILL_MATERIALIZATION_PROFILE } from "../deepseek-harness/deepseek-harness-agent-run-backend-factory.js";
import { GROK_WORKSPACE_SKILL_MATERIALIZATION_PROFILE } from "../grok/grok-workspace-skill-materializer.js";
import { getOldWorkspaceSkillLinks, type WorkspaceSkillLink } from "../shared/old-workspace-skill-links.js";
import { workspaceSkillFolderName } from "../shared/workspace-skill-links.js";

/**
 * For a package that is being removed: removes the unused links to its skills from the saved workspaces and the
 * temporary workspace, in every runtime's skills folder. The skills are read from the package, so its files must still
 * be there. A workspace in a shared folder is left alone and is not read. Never fails: the removal goes on.
 */
export const removePackageSkillLinks = async (packageRoot: string): Promise<void> => {
  try {
    const skills = SkillService.getInstance().listPackageSkills(packageRoot);
    if (skills.length === 0) return;
    const workspaces = new Set([
      ...await getWorkspaceManager().listRegisteredWorkspaceRootPaths(),
      appConfigProvider.config.getTempWorkspaceDir(),
    ]);
    const skillsFolders = [
      CLAUDE_WORKSPACE_SKILL_MATERIALIZATION_PROFILE,
      CODEX_WORKSPACE_SKILL_MATERIALIZATION_PROFILE,
      GROK_WORKSPACE_SKILL_MATERIALIZATION_PROFILE,
      DEEPSEEK_HARNESS_WORKSPACE_SKILL_MATERIALIZATION_PROFILE,
    ].map((profile) => profile.workspaceSkillsRootSegments);
    const links: WorkspaceSkillLink[] = [];
    for (const workspace of workspaces) {
      if (await processFileShares().shareOf(workspace)) continue;
      for (const segments of skillsFolders) {
        for (const skill of skills) {
          links.push({
            entry: path.resolve(workspace, ...segments, workspaceSkillFolderName(skill.name)),
            source: path.resolve(skill.rootPath),
          });
        }
      }
    }
    getOldWorkspaceSkillLinks().removeUnused(links);
  } catch (error) {
    console.warn(`Skill links of the removed package '${packageRoot}' were not all removed: ${String(error)}`);
  }
};
