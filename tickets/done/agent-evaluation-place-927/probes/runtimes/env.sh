T=/private/tmp/e927rt
PROG=/Applications/AutoByteus.app/Contents/MacOS/AutoByteus
ENTRY=/Applications/AutoByteus.app/Contents/Resources/server/dist/app.js
tc() { ELECTRON_RUN_AS_NODE=1 "$PROG" $T/probe/test-copy.mjs "$@"; }
