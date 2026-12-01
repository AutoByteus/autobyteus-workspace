#!/bin/bash
# autobyteus-686: the published state of a beta release, read from GitHub and Docker Hub (public data only).
# usage: published-state.sh <tag> <desktop-run> <docker-run> <android-run> <ios-run> <out-dir>
# writes <out-dir>/published-state.txt and <out-dir>/rollout-ios-key-lines.txt
set -u
TAG="$1"; DESK="$2"; DOCK="$3"; ANDR="$4"; IOS="$5"; OUT="$6"
REPO=AutoByteus/autobyteus-workspace
VER="${TAG#v}"
S="$OUT/published-state.txt"; I="$OUT/rollout-ios-key-lines.txt"
W=$(mktemp -d /tmp/dlv-686-published.XXXXXX)
{
echo "# $TAG (BETA) published state, $(date -u +%FT%TZ)"
echo "## workflow runs (final)"
for pair in "Desktop Release:$DESK" "Server Docker Release:$DOCK" "Android APK Release:$ANDR" "iOS App Store Connect Release:$IOS"; do
  name="${pair%%:*}"; id="${pair##*:}"
  gh run view "$id" --repo $REPO --json status,conclusion,attempt,headSha --jq "\"$name run $id: \(.status) \(.conclusion), attempt \(.attempt), sha \(.headSha[0:10])\""
done
for id in "$DESK" "$DOCK" "$ANDR" "$IOS"; do
  echo "## jobs of run $id (latest attempt)"
  gh run view "$id" --repo $REPO --json jobs --jq '.jobs[]|"  \(.name): \(.conclusion)"'
done
echo "## release"
gh release view "$TAG" --repo $REPO --json name,isPrerelease,isDraft,tagName,targetCommitish,url --jq '"name \(.name); prerelease \(.isPrerelease) draft \(.isDraft) tag \(.tagName) target \(.targetCommitish)"'
echo "GitHub Latest: $(gh release list --repo $REPO --limit 30 --json tagName,isLatest --jq '.[]|select(.isLatest)|.tagName')"
gh release view "$TAG" --repo $REPO --json assets --jq '"assets: \(.assets|length)"'
gh release view "$TAG" --repo $REPO --json assets --jq '.assets[]|[.createdAt,.name]|@tsv' | sort
gh release view "$TAG" --repo $REPO --json assets --jq '[.assets[]|{n:.name,t:.createdAt}]' > "$W/assets.json"
python3 -I - "$W/assets.json" <<'PY'
import json,sys
a=json.load(open(sys.argv[1]))
srv=[x for x in a if x['n'].startswith('autobyteus-server-')]
lat=[x for x in a if x['n'].startswith('latest') and x['n'].endswith('.yml')]
andr=[x for x in a if 'android' in x['n']]
last_srv=max((x['t'] for x in srv),default=''); first_lat=min((x['t'] for x in lat),default='')
print(f"ORDER: {len(a)} assets; {len(srv)} server files, last {last_srv} ; latest*.yml {len(lat)} first {first_lat} ; every latest*.yml newer than all server files: {bool(srv and lat and all(l['t']>=s['t'] for l in lat for s in srv))}")
print({'android':len(andr),'server':len(srv),'latest':len(lat),'desktop':len(a)-len(andr)-len(srv)-len(lat)})
PY
echo "## docker (registry API)"
for t in "$VER" beta latest 1.5.14 1.5.15-beta.4; do
  d=$(curl -sS "https://hub.docker.com/v2/repositories/autobyteus/autobyteus-server/tags/$t" | python3 -I -c 'import json,sys; d=json.load(sys.stdin); print(d.get("digest","?"))' 2>/dev/null)
  echo "autobyteus/autobyteus-server:$t -> $d"
done
curl -sS "https://hub.docker.com/v2/repositories/autobyteus/autobyteus-server/tags/$VER" | python3 -I -c 'import json,sys; d=json.load(sys.stdin)
for i in d.get("images",[]): print("  index entry %s/%s %s"%(i.get("os"),i.get("architecture"),i.get("digest")))' 2>/dev/null
echo "## docker run log: system level and digests"
gh run view "$DOCK" --repo $REPO --log 2>/dev/null | grep -E 'System level|Wrote server-package.json|The pushed .*index lists|Moved .*beta' | sed -E 's/^([^\t]*)\t[^\t]*\t/  \1 | /' | cut -c1-260 | head -12
echo "## released server package descriptions: systemLevel"
( cd "$W" && for arch in x64 arm64; do gh release download "$TAG" --repo $REPO --pattern "autobyteus-server-$VER-linux-$arch.json" --dir . --clobber >/dev/null 2>&1; python3 -I -c "import json,sys; d=json.load(open('autobyteus-server-$VER-linux-$arch.json')); print('  $arch', {k:d.get(k) for k in ('version','systemLevel','arch','platform') if k in d})" 2>/dev/null; done )
echo "## release body starts with:"
gh release view "$TAG" --repo $REPO --json body --jq '.body' | head -3 | cut -c1-160
} > "$S" 2>&1
{
echo "# iOS App Store Connect Release run $IOS attempt 1: key lines of the run log (job | line)"
gh run view "$IOS" --repo $REPO --log 2>/dev/null | grep -E 'Selected Xcode app|Selected iPhoneOS SDK|all [0-9]+ slots match|The demo answers all|MARKETING_VERSION|CURRENT_PROJECT_VERSION|iOS build number|UPLOAD SUCCEEDED|Delivery UUID|Executed [0-9]+ tests|Test Suite .(All|Selected) tests. (passed|failed)' | sed -E 's/^([^\t]*)\t[^\t]*\t/\1 | /' | cut -c1-240
echo "ITMS lines in the iOS log: $(gh run view "$IOS" --repo $REPO --log 2>/dev/null | grep -c 'ITMS-')"
gh run view "$IOS" --repo $REPO --log 2>/dev/null | grep -E 'testScanningTheDemoCodeOpensTheDemo.*(passed|failed)' | sed -E 's/^([^\t]*)\t[^\t]*\t/\1 | /' | head -1 | cut -c1-200
} > "$I" 2>&1
rm -rf "$W"
echo "wrote $S and $I"
