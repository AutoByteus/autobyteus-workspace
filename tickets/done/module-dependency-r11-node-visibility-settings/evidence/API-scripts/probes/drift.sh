set -u
# my own type-drift probes: the two sides of the narrow type (the service and the type) edited one way at a time; `tsc -p tsconfig.build.json --noEmit` on the server's production source; each edit reverted.
S=autobyteus-server-ts
N=$S/src/private-network/node-visibility.ts; V=$S/src/services/server-settings-service.ts
tsc() { ( cd $S && ./node_modules/.bin/tsc -p tsconfig.build.json --noEmit 2>&1 ); }
run() { local out; out=$(tsc); local n; n=$(echo "$out" | grep -c "error TS"); echo "   tsc production errors: $n"; echo "$out" | grep "error TS" | cut -c1-290 | head -4; if [ "$n" -eq 0 ]; then echo "   NOT CAUGHT (no production error)"; else echo "   CAUGHT"; fi; }
d() { # id desc file old new
  echo; echo "=== $1: $2"
  python3 /tmp/api106r11/probes/mutate.py "$3" "$4" "$5" || { echo "   (not applied)"; return; }
  echo "   diff: $(git diff -U0 -- $3 | grep -E '^[-+][^-+]' | tr '\n' ' ' | cut -c1-300)"
  run
  git checkout -q -- $S/src; echo "   reverted; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
}
git checkout -q -- $S/src
echo "=== control: unedited HEAD"; run
d T1 "service side: getBooleanSetting also returns undefined" $V "getBooleanSetting(key: string): boolean | null {" "getBooleanSetting(key: string): boolean | null | undefined {"
d T2 "service side: setBooleanSetting renamed (the composition no longer fits the narrow type)" $V "setBooleanSetting(key: string, enabled: boolean): void {" "writeBooleanSetting(key: string, enabled: boolean): void {"
d T3 "service side: setBooleanSetting takes a third required argument" $V "setBooleanSetting(key: string, enabled: boolean): void {" "setBooleanSetting(key: string, enabled: boolean, source: string): void {"
d T4 "type side: the narrow type asks for a method the service does not have" $N "  setBooleanSetting(key: string, enabled: boolean): void;
}>;" "  setBooleanSetting(key: string, enabled: boolean): void;
  flushSetting(): void;
}>;"
d T5 "type side: the narrow type's getter returns a plain boolean (service returns boolean | null)" $N "getBooleanSetting(key: string): boolean | null;" "getBooleanSetting(key: string): boolean;"
echo; echo "=== informational (not an edit): a setter returning Promise<void> stays assignable to a void-returning type (code review C-2): the base's Pick<...> had the same property"
echo; echo "=== restore: control again"; git checkout -q -- $S/src; run
echo "final: HEAD $(git rev-parse HEAD); tracked changes $(git status --porcelain --untracked-files=no | wc -l)"
