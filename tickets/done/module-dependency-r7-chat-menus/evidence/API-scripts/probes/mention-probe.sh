set -u
# usage: mention-probe.sh <plain|patched> <head|base> <outname>
MODE=$1; REF=$2; NAME=$3
HEAD0=2edae062794c44bbd7addb8ca4e9f2bdc45b21c3
BASE=4d7ac9f562f97fced3f83d7f5911ba2452bb2c2b
OUT=$HOME/../out/$NAME
FIX=autobyteus-web/tests/e2e/fixtures/composer-mention-discoverability.page.vue
PRB=autobyteus-web/tests/e2e/composer/composer-mention-discoverability-probe.mjs
cleanup() {
  git checkout -q -- autobyteus-web 2>/dev/null
  git checkout -q --detach $HEAD0
  echo "restored: HEAD $(git rev-parse HEAD); tracked changes: $(git status --porcelain --untracked-files=no | wc -l); leftover probe pages: $(ls autobyteus-web/pages/api-e2e-* 2>/dev/null | wc -l)"
}
trap cleanup EXIT
test "$(git status --porcelain --untracked-files=no | wc -l)" = 0 || { echo "clone has tracked changes at start"; git status --porcelain --untracked-files=no | head; exit 3; }
test "$(ls autobyteus-web/pages/api-e2e-* 2>/dev/null | wc -l)" = 0 || { echo "leftover probe page at start"; exit 3; }
[ "$REF" = base ] && git checkout -q --detach $BASE
echo "probe at $(git rev-parse HEAD) ($REF), mode=$MODE; module present at: $(ls autobyteus-web/utils/chat/chatComposerMenus.ts autobyteus-web/components/chat/chatComposerMenus.ts 2>/dev/null | tr '\n' ' ')"
if [ "$MODE" = r7d ]; then
  python3 /tmp/api100r7/probes/patch-mention-r7d.py
  echo "--- the diagnostic patch (reverted afterwards): $(git diff --stat -- autobyteus-web | tail -1)"
fi
if [ "$MODE" = patched ]; then
  sed -i 's/messages: ctx\.value\.state\.conversation\.messages,/messages: ctx.value.state.conversation.messages, pending: ctx.value.state.pendingMessages,/' $FIX
  sed -i "s/accepted\.messages\.length === 1 \&\& accepted\.messages\[0\]\.mentionNames\[0\] === 'Product Team'/accepted.messages.length === 0 \&\& accepted.pending.length === 1 \&\& accepted.pending[0].mentionNames[0] === 'Product Team'/" $PRB
  echo "--- the diagnostic patch (reverted afterwards):"; git diff -U0 -- autobyteus-web | grep -E '^[-+][^-+]' | cut -c1-330
fi
mkdir -p "$HOME/../out"
pnpm -C autobyteus-web test:e2e:composer-mention-discoverability --output-dir "$OUT" --browser-executable /usr/bin/chromium 2>&1 | tail -25 | cut -c1-300
echo "probe exit: ${PIPESTATUS[0]}"
node -e '
const e=JSON.parse(require("fs").readFileSync(process.argv[1]+"/evidence.json","utf8"));
console.log("browser:",e.browser,"| cases:",Object.entries(e.cases).map(([k,v])=>k+"="+v.result).join(" "),"| pageErrors:",e.pageErrors.length,"| cleanup:",JSON.stringify(e.cleanup));
for (const [k,v] of Object.entries(e.cases)) if (v.result==="Fail") { console.log("FAIL",k,v.message); const a=v.details; if (a) console.log("  details: messages="+JSON.stringify(a.messages)+" pending="+JSON.stringify(a.pending)+" text="+JSON.stringify(a.text)+" chosen="+(a.chosen||[]).length+" attachments="+(a.attachments||[]).length); }
if (e.failure) console.log("failure:", e.failure.message);
const b3=e.cases.B03; if (b3 && b3.result==="Pass") { const a=b3.details.accepted; console.log("B03 accepted: messages="+a.messages.length+" pending="+JSON.stringify((a.pending||[]).map(p=>({text:p.text,mentionNames:p.mentionNames})))+" chosen="+a.chosen.length+" attachments="+a.attachments.length+" text="+JSON.stringify(a.text)); }
' "$OUT"
ls "$OUT" | tr '\n' ' '; echo
