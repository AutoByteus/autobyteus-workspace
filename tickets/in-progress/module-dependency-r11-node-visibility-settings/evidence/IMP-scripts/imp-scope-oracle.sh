#!/bin/bash
D=$(cat /tmp/98r11-D.txt); export D; source "$D/lib"; cd $W
BASE=5b7bc71aea
fail=0
ok()  { echo "PASS  $*"; }
bad() { echo "FAIL  $*"; fail=1; }
expected=$(printf '%s\n' autobyteus-server-ts/src/private-network/node-visibility.ts autobyteus-server-ts/tests/unit/private-network/node-info.test.ts | LC_ALL=C sort)
actual=$(git diff --name-only $BASE HEAD -- . ':!tickets' | LC_ALL=C sort)
[ "$expected" = "$actual" ] && ok "the product diff against $BASE is exactly node-visibility.ts and node-info.test.ts" || { bad "product diff differs"; diff <(echo "$expected") <(echo "$actual"); }
[ "$(git diff --name-only $BASE HEAD -- autobyteus-server-ts/src)" = "autobyteus-server-ts/src/private-network/node-visibility.ts" ] && ok "the diff under autobyteus-server-ts/src is exactly private-network/node-visibility.ts" || bad "src diff differs"
python3 - <<'PY'
import subprocess
d = subprocess.run(['git','diff','-U0','5b7bc71aea','HEAD','--','autobyteus-server-ts/src/private-network/node-visibility.ts'],capture_output=True,text=True).stdout.splitlines()
rem=[l[1:] for l in d if l.startswith('-') and not l.startswith('---')]
add=[l[1:] for l in d if l.startswith('+') and not l.startswith('+++')]
exp_rem=['import type { ServerSettingsService } from "../services/server-settings-service.js";','','    settings: Pick<ServerSettingsService, "getBooleanSetting" | "setBooleanSetting">;']
exp_add=['/** The two settings NodeVisibility reads and writes (the server settings service provides them). */','type VisibilitySettings = Readonly<{','  getBooleanSetting(key: string): boolean | null;','  setBooleanSetting(key: string, enabled: boolean): void;','}>;','','    settings: VisibilitySettings;']
import sys
ok = rem==exp_rem and sorted(add)==sorted(exp_add)
print(('PASS  ' if ok else 'FAIL  ')+'the src diff is only the removed import (and its blank line), the added local type and the changed settings line')
if not ok: print('removed',rem); print('added',add); sys.exit(1)
PY
[ $? = 0 ] || fail=1
git grep -n -E "from ['\"](\.\./)+services/" -- autobyteus-server-ts/src/private-network >/dev/null && bad "private-network still imports services" || ok "git grep -n -E \"from ['\\\"](\\.\\./)+services/\" -- autobyteus-server-ts/src/private-network finds nothing"
[ "$(git grep -n "VisibilitySettings" -- autobyteus-server-ts | wc -l)" = "2" ] && [ -z "$(git grep -n "export.*VisibilitySettings" -- autobyteus-server-ts)" ] && ok "VisibilitySettings: two occurrences (the type and its one use), not exported" || bad "VisibilitySettings occurrences"
for f in server-settings-service.ts private-network-composition.ts; do [ -z "$(git diff --name-only $BASE HEAD | grep "$f")" ] && ok "$f untouched" || bad "$f changed"; done
[ -z "$(git diff --name-only $BASE HEAD | grep -v '^tickets/' | grep -E 'package\.json$|pnpm-lock|\.md$|\.github/|RELEASE|DESIGN|TESTING|AGENTS|docs/')" ] && ok "no package.json, lockfile, Markdown, docs, workflow or rule-file change outside tickets/" || bad "manifest, doc or rule-file change"
echo "INFO  numstat: $(git diff --numstat $BASE HEAD -- . ':!tickets' | tr '\t' ' ' | tr '\n' ';')"
echo "INFO  node-visibility.ts non-empty lines base $(git show $BASE:autobyteus-server-ts/src/private-network/node-visibility.ts | grep -c .) -> now $(grep -c . autobyteus-server-ts/src/private-network/node-visibility.ts)"
[ -z "$(git ls-files -o --exclude-standard autobyteus-server-ts)" ] && ok "no untracked file under autobyteus-server-ts" || bad "untracked files under autobyteus-server-ts"
echo "INFO  untracked outside it (build output of the shared packages, never staged): $(git ls-files -o --exclude-standard | cut -d/ -f1-2 | sort | uniq -c | tr '\n' ';')"
echo "INFO  tracked-file diff in the working tree: $(git diff --stat | tail -1)"
echo "INFO  origin/personal $(git rev-parse origin/personal) merge-base $(git merge-base HEAD origin/personal)"
[ $fail = 0 ] && echo "RESULT all checks pass" || echo "RESULT failures above"
exit $fail
