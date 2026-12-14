set -u
K=autobyteus-application-devkit; M=$K/src/standalone/standalone-application-target.ts
PAT="standalone target"
git checkout -q -- $K/src
run() { # label
  rm -rf $K/dist
  pnpm -C $K build > $TMPDIR/mb.out 2>&1; local b=$?
  if [ $b -ne 0 ]; then echo "   BUILD FAILED ($b): $(grep -m2 'error TS' $TMPDIR/mb.out | cut -c1-200)"; return; fi
  ( cd $K && node --import ./tests/helpers/raised-minimum.mjs --test --test-timeout=20000 --test-name-pattern "$PAT" tests/application-devkit.test.mjs 2>&1 ) > $TMPDIR/mt.out
  echo "   result: $(grep -E '^# (tests|pass|fail)' $TMPDIR/mt.out | tr '\n' ' ')"
  grep -E "^not ok" $TMPDIR/mt.out | sed -E 's/^not ok [0-9]+ - /   KILLED BY: /' | cut -c1-170
  if ! grep -q "^not ok" $TMPDIR/mt.out && grep -q "^# fail 0" $TMPDIR/mt.out; then echo "   SURVIVED (no case failed)"; fi
}
mut() { # id desc old new
  echo; echo "=== $1: $2"
  python3 /tmp/api103r9/probes/mutate.py $M "$3" "$4" || { echo "   (not applied)"; return; }
  echo "   diff: $(git diff -U0 -- $M | grep -E '^[-+][^-+]' | tr '\n' ' ' | cut -c1-260)"
  run
  git checkout -q -- $K/src; echo "   reverted; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
}
echo "=== control: unmutated, same command"; run
mut MUT-A "start: a --package-root override is not made absolute" "path.resolve(input.packageRoot ?? input.state.outputPackageRoot)" "(input.packageRoot ?? input.state.outputPackageRoot)"
mut MUT-B "start: a --data-dir override is not made absolute" "path.resolve(input.dataDir ?? " "(input.dataDir ?? "
mut MUT-C "start: the default data dir folder name changed" "'standalone-data'" "'data'"
mut MUT-D "start: the default package ignores the state's output package root" "input.packageRoot ?? input.state.outputPackageRoot" "input.packageRoot ?? path.join(projectRoot, 'dist', 'importable-package')"
mut MUT-E "dev: the refusal ignores a --data-dir given alone" "(input.packageRoot || input.dataDir)" "(input.packageRoot)"
mut MUT-F "dev: the refusal needs both overrides" "(input.packageRoot || input.dataDir)" "(input.packageRoot && input.dataDir)"
mut MUT-G "dev: the refusal message loses its full stop" "'--dev cannot be combined with --package-root or --data-dir.'" "'--dev cannot be combined with --package-root or --data-dir'"
mut MUT-H "dev: package folder renamed" "'.autobyteus', 'dev', 'package'" "'.autobyteus', 'dev', 'pkg'"
mut MUT-I "dev: data folder moved" "'.autobyteus', 'dev', 'data'" "'.autobyteus', 'dev-data'"
mut MUT-J "dev: the result is not frozen" "return Object.freeze({
      packageRoot: path.join(" "return ({
      packageRoot: path.join("
mut MUT-K "start: the result is not frozen" "return Object.freeze({
    packageRoot: path.resolve(" "return ({
    packageRoot: path.resolve("
mut MUT-L "dev: the local id is a constant instead of the manifest id" "'.autobyteus', 'dev', 'data'),
      localApplicationId: input.state.manifest.id," "'.autobyteus', 'dev', 'data'),
      localApplicationId: 'dev-app',"
mut MUT-M "start: the local id is a constant instead of the manifest id" "'standalone-data')),
    localApplicationId: input.state.manifest.id," "'standalone-data')),
    localApplicationId: 'start-app',"
mut MUT-N "the dev refusal fires in start mode instead of dev mode" "if (input.mode === 'dev' && (input.packageRoot || input.dataDir))" "if (input.mode === 'start' && (input.packageRoot || input.dataDir))"
mut MUT-O "informational: an empty-string package root counts as given (?? -> ||); the callers' readStringFlag maps '' to null" "input.packageRoot ?? input.state.outputPackageRoot" "input.packageRoot || input.state.outputPackageRoot"
mut MUT-P "informational: the resolver's own path.resolve of the project root is dropped; every caller passes an already resolved root" "const projectRoot = path.resolve(input.projectRoot);" "const projectRoot = input.projectRoot;"
echo; echo "=== restore: rebuild at HEAD and rerun the same command (control)"; git checkout -q -- $K/src; run
rm -rf $K/dist; pnpm -C $K build > $TMPDIR/mb.out 2>&1; echo "dist rebuilt at HEAD (exit $?)"
echo "final: HEAD $(git rev-parse HEAD); tracked changes $(git status --porcelain --untracked-files=no | wc -l)"
