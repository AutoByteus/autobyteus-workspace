#!/bin/bash
# ARCH-REV-002: a real server as the instance that is started inside an instance, with the planned rule (probes/sandbox-folders.mjs).
# usage: bash inner-instance-mac.sh </dev/null
HERE=$(cd "$(dirname "$0")/.." && pwd); D=$(mktemp -d /private/var/tmp/inner1050.XXXX); H=$D/home; mkdir -p $H/.autobyteus $H/projects
APP=/Applications/AutoByteus.app/Contents
O=$D/t/autobyteus-evaluation-n-ei_00000000aa; A=/private/tmp/ei_00000000aa; I=$A/autobyteus-evaluation-n-ei_00000000bb; B=$A/ei_00000000bb
mkdir -p $O/work/pkg/agents $A $I/server-data $B; echo agent > $O/work/pkg/agents/a; : > $I/server-data/.env
cat > $I/try.sh <<X
echo "real path of the own folder:      \$(node -e 'console.log(require("fs").realpathSync("$I"))' 2>&1 | grep -E '^/|^Error' | head -1)"
echo "real path of the own temporary:   \$(node -e 'console.log(require("fs").realpathSync("$B"))' 2>&1 | grep -E '^/|^Error' | head -1)"
echo "package in the outer work folder: \$(cat $O/work/pkg/agents/a 2>&1)"
cd $APP/Resources/server
ELECTRON_RUN_AS_NODE=1 AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL=own_x AUTOBYTEUS_SERVER_HOST=http://127.0.0.1:29871 TMPDIR=$B $APP/MacOS/AutoByteus dist/app.js --host 127.0.0.1 --port 29871 --data-dir $I/server-data > $I/log 2>&1 &
S=\$!; for i in \$(seq 40); do curl -s -m1 -o /dev/null http://127.0.0.1:29871/rest/health && { echo "server: healthy"; break; }; kill -0 \$S 2>/dev/null || { echo "server: ended"; break; }; sleep .5; done
kill \$S 2>/dev/null; wait \$S; grep -m3 -E 'Error|EPERM|not permitted' $I/log
X
env -i HOME=$H USER=$USER PATH=$PATH OWN_TEMPORARY=$A node $HERE/sandbox-folders.mjs run $O $H "" -- env OWN_TEMPORARY=$B node $HERE/sandbox-folders.mjs run $I $H $O/work/pkg -- bash $I/try.sh
rm -rf $D $A
