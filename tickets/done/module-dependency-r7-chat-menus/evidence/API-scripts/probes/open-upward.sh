set -u
REF=${1:-head}; TAG=${2:-a}; CASES=${3:-U01,U02}
HEAD0=2edae062794c44bbd7addb8ca4e9f2bdc45b21c3
BASE=4d7ac9f562f97fced3f83d7f5911ba2452bb2c2b
test "$(git rev-parse HEAD)" = "$HEAD0" || { echo "clone not at HEAD0"; exit 3; }
test "$(git status --porcelain --untracked-files=no | wc -l)" = 0 || { echo "tracked changes at start"; exit 3; }
trap 'git checkout -q -- autobyteus-web 2>/dev/null; git checkout -q --detach $HEAD0; echo "restored: HEAD $(git rev-parse HEAD); tracked changes $(git status --porcelain --untracked-files=no | wc -l); leftover pages $(ls autobyteus-web/pages/api-e2e-* 2>/dev/null | wc -l)"' EXIT
[ "$REF" = base ] && git checkout -q --detach $BASE
echo "open-upward $CASES at $(git rev-parse HEAD) ($REF); module at: $(ls autobyteus-web/utils/chat/chatComposerMenus.ts autobyteus-web/components/chat/chatComposerMenus.ts 2>/dev/null | tr '\n' ' ')"
pnpm -C autobyteus-web test:e2e:chat-composer-menus-open-upward --output-dir "$HOME/../out/API-12-$REF-$TAG" --cases $CASES --browser-executable /usr/bin/chromium
echo "probe exit: $?"
