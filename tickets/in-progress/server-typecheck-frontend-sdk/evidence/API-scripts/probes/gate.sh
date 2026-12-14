set -u
SDK=autobyteus-application-frontend-sdk
chk() { if [ -e "$SDK/dist" ]; then echo "SDK dist $1: PRESENT ($(find $SDK/dist -type f | wc -l) files)"; else echo "SDK dist $1: absent"; fi; }
chk "before the gate"
echo "git status --porcelain before: $(git status --porcelain | wc -l) lines"
echo "\$ pnpm -C autobyteus-server-ts typecheck"
pnpm -C autobyteus-server-ts typecheck
rc=$?
echo "gate exit code: $rc"
chk "after the gate"
echo "git status --porcelain after: $(git status --porcelain | wc -l) lines"; git status --porcelain | head -5
exit $rc
