set -u
f=autobyteus-application-frontend-sdk/src/application-client.ts
trap 'git checkout -- "$f"; echo "restored: tracked changes now: $(git status --porcelain --untracked-files=no | wc -l)"' EXIT
d=autobyteus-application-frontend-sdk/dist/application-client.d.ts
echo "SDK dist present: $(find autobyteus-application-frontend-sdk/dist -type f | wc -l) files (built from the unmodified source)"
echo "dist declaration before (stale-to-be): $(grep -n 'getApplicationInfo' $d | head -2)"
sed -i '57s/getApplicationInfo:/getApplicationInfoStaleProbe:/' "$f"
echo "--- temporary change in SDK src (never committed), dist NOT rebuilt:"; git diff -U0 -- "$f"
echo "dist declaration after the src change (must be unchanged = stale): $(grep -n 'getApplicationInfo' $d | head -2)"
echo "\$ pnpm -C autobyteus-server-ts typecheck"
pnpm -C autobyteus-server-ts typecheck
rc=$?
echo "gate exit code with a stale dist and a changed source: $rc"
exit $rc
