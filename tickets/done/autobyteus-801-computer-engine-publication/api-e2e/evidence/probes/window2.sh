set -eu
R=/private/tmp/a801
BIN="$HOME/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"
test -x "$BIN"
test -s "$R/viewer"
grep -Eq '^http://127.0.0.1:[0-9]+/guest-[0-9a-f-]+$' "$R/viewer"
if pgrep -x 'Google Chrome for Testing' >/dev/null; then exit 2; fi
echo $$ >$R/viewer.pid
exec env -i HOME=$R/home USER="$USER" LOGNAME="$LOGNAME" PATH="$PATH" TMPDIR=$R/tmp "$BIN" --no-first-run --no-default-browser-check --disable-background-networking --disable-sync --user-data-dir=$R/profile2 --window-size=1280,790 --new-window "$(cat "$R/viewer")" >$R/logs/viewer.log 2>&1
