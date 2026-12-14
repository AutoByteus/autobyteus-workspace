set -u
K=autobyteus-application-devkit; R=$K/src/standalone/standalone-application-target.ts
PS=$K/src/development/application-development-project-state.ts; SS=$K/src/development/studio-development-session.ts
git checkout -q -- $K/src
build() {
  rm -rf $K/dist; pnpm -C $K build > $TMPDIR/db.out 2>&1; local b=$?
  echo "   devkit build exit: $b"
  echo "   error TS lines: $(grep -c 'error TS' $TMPDIR/db.out); files with errors:"; grep 'error TS' $TMPDIR/db.out | sed -E 's/\(([0-9]+),[0-9]+\).*/:\1/' | sort -u | sed 's/^/     /'
  grep -m1 -A3 'error TS' $TMPDIR/db.out | sed 's/^/   first error: /' | cut -c1-220
}
drift() { echo; echo "=== $1"; shift; "$@"; echo "   diff: $(git diff -U0 -- $K/src | grep -E '^[-+][^-+]' | tr '\n' ' ' | cut -c1-300)"; build; git checkout -q -- $K/src; echo "   reverted; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"; }
echo "=== control: unmutated"; build
d_producer() { sed -i 's/^  outputPackageRoot: string;/  outputRoot: string;/; s/^    outputPackageRoot: path.resolve(/    outputRoot: path.resolve(/' $PS; sed -i 's/state\.outputPackageRoot/state.outputRoot/g' $SS; }
d_narrow_rename() { sed -i 's/^  outputPackageRoot: string;/  outputRoot: string;/; s/input\.state\.outputPackageRoot/input.state.outputRoot/' $R; }
d_narrow_idtype() { sed -i 's/manifest: Readonly<{ id: string }>;/manifest: Readonly<{ id: number }>;/' $R; }
d_narrow_extra() { sed -i 's/^  outputPackageRoot: string;/  outputPackageRoot: string;\n  extra: string;/' $R; }
d_producer_idrename() { python3 /tmp/api103r9/probes/mutate.py $R "localApplicationId: input.state.manifest.id,
    });
  }" "localApplicationId: input.state.manifest.id,
    });
  }"; }
drift "D-P: the PRODUCER renames outputPackageRoot -> outputRoot (state type, its constructor and the Studio session; the standalone resolver and its three callers untouched): the callers must fail" d_producer
drift "D-A: the narrow type renames outputPackageRoot -> outputRoot (type and the one read): the three callers must fail" d_narrow_rename
drift "D-B: the narrow type says manifest.id is a number: the callers (string id) must fail" d_narrow_idtype
drift "D-C: the narrow type asks for a field the project state does not have (extra: string): the callers must fail" d_narrow_extra
echo; echo "=== restore: rebuild at HEAD"; git checkout -q -- $K/src; build
echo "final: HEAD $(git rev-parse HEAD); tracked changes $(git status --porcelain --untracked-files=no | wc -l)"
