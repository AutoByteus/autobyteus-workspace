#!/bin/bash
# IMP-07 "before" (autobyteus-738): the composer, its mirror and the /mobile shell at origin/personal (127bc64358), the probe run,
# the files restored and compared. Run from the worktree root.
set -euo pipefail
BASE=127bc64358
E=tickets/in-progress/ios-1515-demo-fixes-738/evidence/implementation
FILES="autobyteus-web/components/agentInput/AgentUserInputTextArea.vue autobyteus-web/components/agentInput/ComposerMentionMirror.vue autobyteus-web/components/mobile/MobileRemoteAccessShell.vue"
BACKUP=$(mktemp -d)
tar -cf "$BACKUP/changed.tar" $FILES
for f in $FILES; do git show "$BASE:./$f" > "$f"; done
set +e
(cd autobyteus-web && node "../$E/IMP-07-composer-width-probe.mjs" --label=before --output-dir="../$E")
STATUS=$?
set -e
tar -xf "$BACKUP/changed.tar"
mkdir "$BACKUP/check" && tar -xf "$BACKUP/changed.tar" -C "$BACKUP/check"
for f in $FILES; do cmp "$f" "$BACKUP/check/$f"; done
git diff --quiet HEAD -- $FILES && echo "restored, identical to HEAD; probe exit $STATUS"
rm "$BACKUP/changed.tar" && rm -r "$BACKUP/check" && rmdir "$BACKUP"
