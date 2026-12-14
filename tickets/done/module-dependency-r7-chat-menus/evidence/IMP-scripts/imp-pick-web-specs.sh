#!/usr/bin/env bash
# Builds the list of web specs for Round 7 (autobyteus-100): the web-nuxt files of the catalog groups `composer`,
# `run-settings` and `workspaces` (pnpm test-catalog:files), plus the search hits in other groups that mount a changed
# importer (git grep over the importers' names), sorted. usage (repository root): bash imp-pick-web-specs.sh > list.txt
set -eu
groups_files() { # the web-nuxt files of the named groups
  node scripts/test-catalog/files.mjs "$@" | awk '/^web-nuxt \(/{on=1; next} /^[a-z-]+.* \([0-9]+\)$/{on=0} /^## /{on=0} on && /^  autobyteus-web\//{gsub(/^  /,""); print}'
}
{
  groups_files composer run-settings workspaces
  printf '%s\n' \
    autobyteus-web/pages/__tests__/web-shell/chat.spec.ts \
    autobyteus-web/components/layout/__tests__/WorkspaceAdaptiveLayout.spec.ts \
    autobyteus-web/components/workspace/team/__tests__/TeamFocusSendWorkflow.spec.ts \
    autobyteus-web/components/workspace/org/__tests__/AgentOrgWorkspaceConfigBoundary.spec.ts \
    autobyteus-web/components/applications/setup/__tests__/ApplicationAgentLaunchProfileEditor.spec.ts \
    autobyteus-web/components/applications/setup/__tests__/ApplicationTeamLaunchProfileEditor.spec.ts \
    autobyteus-web/components/chat/__tests__/composer/chatComposerMenus.spec.ts
} | LC_ALL=C sort -u
