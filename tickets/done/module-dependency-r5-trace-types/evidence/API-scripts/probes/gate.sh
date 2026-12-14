set -u
M=autobyteus-ts/dist/memory/llm-request-recovery-trace.js
chk() { if [ -e "$M" ]; then echo "core dist has the new module $1: yes ($(wc -c < $M) bytes)"; else echo "core dist has the new module $1: no"; fi; }
chk "before the gate"
echo "git status --porcelain before: $(git status --porcelain | wc -l) lines"
echo "\$ pnpm -C autobyteus-server-ts typecheck"
pnpm -C autobyteus-server-ts typecheck
rc=$?
echo "gate exit code: $rc"
chk "after prepare"
[ -e autobyteus-ts/dist/memory/llm-request-recovery-trace.d.ts ] && echo "core dist declaration present: yes"
echo "built module content:"; cat $M
echo "git status --porcelain after (tracked changes only): $(git status --porcelain --untracked-files=no | wc -l)"
exit $rc
