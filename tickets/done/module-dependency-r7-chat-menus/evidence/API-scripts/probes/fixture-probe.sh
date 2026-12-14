set -u
# usage: fixture-probe.sh <name>   (runs at the clone's HEAD; fresh --output-dir under $HOME/../out)
N=$1; REF=${2:-head}; MODE=${3:-plain}
OUT=$HOME/../out/API-09-$N-$REF; [ "$MODE" = patched ] && OUT=$OUT-patched; [ -n "${4:-}" ] && OUT=$OUT-$4
BASE=4d7ac9f562f97fced3f83d7f5911ba2452bb2c2b
CH=/usr/bin/chromium
HEAD0=2edae062794c44bbd7addb8ca4e9f2bdc45b21c3
test "$(git rev-parse HEAD)" = "$HEAD0" || { echo "clone not at HEAD0"; exit 3; }
test "$(git status --porcelain --untracked-files=no | wc -l)" = 0 || { echo "tracked changes at start"; exit 3; }
test "$(ls autobyteus-web/pages/api-e2e-* 2>/dev/null | wc -l)" = 0 || { echo "leftover probe page at start"; exit 3; }
trap 'git checkout -q -- autobyteus-web 2>/dev/null; git checkout -q --detach $HEAD0; echo "restored: HEAD $(git rev-parse HEAD)"' EXIT
[ "$REF" = base ] && git checkout -q --detach $BASE
echo "probe $N at $(git rev-parse HEAD) ($REF); module at: $(ls autobyteus-web/utils/chat/chatComposerMenus.ts autobyteus-web/components/chat/chatComposerMenus.ts 2>/dev/null | tr '\n' ' ')"
if [ "$MODE" = patched ]; then
  case $N in
    fresh-run-auto-approval-r7d)
      python3 /tmp/api100r7/probes/patch-r7d.py ;;
    fresh-run-auto-approval)
      sed -i "s/^    default: throw new Error(\`Unexpected GraphQL operation \${name}\`)/    case 'GetExtensions': return { extensions: { catalog: 'verified', platform: 'linux-arm64', extensions: [] } }\n&/" autobyteus-web/tests/e2e/run-settings/fresh-run-auto-approval-probe.mjs ;;
    existing-run-model-config)
      sed -i "s/^  throw new Error(\`Unexpected GraphQL operation '\${operationName || 'unknown'}'\`)/  if (operationName === 'GetExtensions') return { data: { extensions: { catalog: 'verified', platform: 'linux-arm64', extensions: [] } } }\n&/" autobyteus-web/tests/e2e/run-settings/existing-run-model-config-probe.mjs ;;
    notice-row-presentation)
      python3 /tmp/api100r7/probes/patch-notice.py ;;
    *) echo "no patch defined for $N"; exit 4 ;;
  esac
  echo "--- the diagnostic patch (reverted afterwards):"; git diff -U0 -- autobyteus-web | grep -E '^[-+][^-+]' | cut -c1-260
fi
case $N in
  fresh-run-auto-approval|fresh-run-auto-approval-r7d|existing-run-model-config|agent-org-draft-retention|workspaces-sidebar-dock|interrupt-result-presentation|composer-voice-lifetime)
    pnpm -C autobyteus-web test:e2e:${N%-r7d} --output-dir "$OUT" --browser-executable $CH ;;
  background-contention)
    pnpm -C autobyteus-web test:e2e:background-contention --output-dir "$OUT" --browser-executable $CH ;;
  notice-row-presentation)
    pnpm -C autobyteus-web test:e2e:notice-row-presentation --output-dir="$OUT" --browser-executable=$CH ;;
  task-agent-sibling-sidebar)
    (cd autobyteus-web && node tests/e2e/collaboration/task-agent-sibling-sidebar-probe.mjs --output-dir "$OUT" --browser-executable $CH) ;;
  *) echo "unknown probe $N"; exit 4 ;;
esac
rc=$?
echo "probe exit: $rc"
echo "output files: $(ls "$OUT" 2>/dev/null | tr '\n' ' ')"
echo "after: tracked changes $(git status --porcelain --untracked-files=no | wc -l); leftover probe pages $(ls autobyteus-web/pages/api-e2e-* 2>/dev/null | wc -l)"
exit $rc
