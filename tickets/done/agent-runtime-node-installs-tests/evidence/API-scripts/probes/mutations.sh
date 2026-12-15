set -u
# API-07: my own mutants of the harness PATH (H*) and of the real lookup (S*); each is one exact single-occurrence edit, the three files of the folder run, the failing cases are named by group, then it is reverted.
DIR=autobyteus-server-ts/tests/unit/runtime-management/agent-runtime-installs
FX=$DIR/node-installs-fixtures.ts
SHIM=autobyteus-server-ts/src/runtime-management/agent-runtime-installs/runtime-shim.ts
OPEN=autobyteus-server-ts/src/runtime-management/agent-runtime-installs/agent-runtime-node-installs.ts
T=tests/unit/runtime-management/agent-runtime-installs
FILES="$T/agent-runtime-node-installs.test.ts $T/node-installs-files.test.ts $T/agent-runtime-node-policy.test.ts"
SP='startPath: [imageBin, systemBin].join(path.delimiter),'
git checkout -q -- autobyteus-server-ts
run() {
  pnpm -C autobyteus-server-ts exec vitest run $FILES --no-watch --reporter=verbose > $TMPDIR/mt.out 2>&1; local rc=$?
  echo "   result: exit $rc; $(grep -a -E '^\s*(Test Files|Tests)\s' $TMPDIR/mt.out | sed -E 's/^\s+//' | tr '\n' ' ')"
  grep -a -E "^\s*×" $TMPDIR/mt.out | sed -E 's/^\s*× //; s/ [0-9]+ms$//; s#'"$T"'/##' | LC_ALL=C sort -u > $TMPDIR/mt.fail
  echo "   failing cases: $(wc -l < $TMPDIR/mt.fail); by file: $(sed -E 's/ > .*//' $TMPDIR/mt.fail | LC_ALL=C sort | uniq -c | tr -s ' ' | tr '\n' ';')"
  echo "   by group: $(sed -E 's/^[^>]*> (AgentRuntimeNodeInstalls[^>]*|[^>]*) > .*/\1/' $TMPDIR/mt.fail | LC_ALL=C sort | uniq -c | tr -s ' ' | tr '\n' ';' | cut -c1-300)"
  head -3 $TMPDIR/mt.fail | sed 's/^/   e.g. /' | cut -c1-230
}
mut() { # id file desc old new
  echo; echo "=== $1: $3"
  python3 /tmp/api108r13/probes/mutate.py "$2" "$4" "$5" || { echo "   (not applied)"; return; }
  echo "   diff: $(git diff -U0 -- $2 | grep -a -E '^[-+][^-+]' | tr '\n' ' ' | cut -c1-330)"
  run
  git checkout -q -- autobyteus-server-ts; echo "   reverted; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
}
echo "=== H0 control: unmutated HEAD, same command"; run
mut H1 $FX "the base's PATH: image-bin then /usr/bin then /bin" "$SP" 'startPath: [imageBin, "/usr/bin", "/bin"].join(path.delimiter),'
mut H2 $FX "image-bin then /usr/bin only" "$SP" 'startPath: [imageBin, "/usr/bin"].join(path.delimiter),'
mut H3 $FX "image-bin then /bin only" "$SP" 'startPath: [imageBin, "/bin"].join(path.delimiter),'
mut H4 $FX "image-bin alone (no stand-in folder)" "$SP" 'startPath: [imageBin].join(path.delimiter),'
mut H5 $FX "the stand-in folder first, image-bin second" "$SP" 'startPath: [systemBin, imageBin].join(path.delimiter),'
mut H6 $FX "image-bin then /usr/local/bin (where this machine keeps agy)" "$SP" 'startPath: [imageBin, "/usr/local/bin"].join(path.delimiter),'
mut H7 $FX "what production passes: image-bin then the process PATH" "$SP" 'startPath: [imageBin, process.env.PATH ?? ""].join(path.delimiter),'
mut H8 $FX "an empty start PATH (image copies cannot be found at all)" "$SP" 'startPath: "",'
mut H9 $FX "the stand-in folder is searched: a fake codex 9.9.9 is put into it" "  fs.mkdirSync(systemBin);" '  fs.mkdirSync(systemBin); versionProgram(path.join(systemBin, "codex"), "codex", "9.9.9");'
mut S1 $SHIM "real lookup: only the first PATH folder is read" 'for (const folder of searchPath.split(path.delimiter)) {' 'for (const folder of searchPath.split(path.delimiter).slice(0, 1)) {'
mut S2 $SHIM "real lookup: the store's own bin is not excluded" 'path.resolve(folder) === excluded) continue;' 'false) continue;'
mut S3 $SHIM "real lookup: relative folders are not skipped" '!path.isAbsolute(folder) || ' ''
mut S4 $SHIM "real lookup: the executable check is gone" 'fs.accessSync(candidate, fs.constants.X_OK);' '// executable check removed'
mut S5 $OPEN "open() ignores the start PATH (searches nothing)" 'findCommandOnPath(command, this.dependencies.startPath, this.layout.binDir)' 'findCommandOnPath(command, "", this.layout.binDir)'
echo; echo "final: HEAD $(git rev-parse HEAD); tracked changes $(git status --porcelain --untracked-files=no | wc -l); untracked under autobyteus-server-ts: $(git status --porcelain | grep -c '^?? autobyteus-server-ts/')"
