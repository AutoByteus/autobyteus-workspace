#!/bin/bash
# autobyteus-808: pulls into the shared test engine (/private/tmp/ab808e) the pinned plain image and the base release's
# node image (1.5.16-beta.5, the release this branch is built on), then builds the node image ab808/autobyteus-server:t1
# from it with this build's dists over its server package (TESTING.md Computers; as 770's node-image-r2.sh): the server's
# dist, autobyteus-ts's and each workspace package's that the server package carries.
set -e
export DOCKER_HOST=unix:///private/tmp/ab808e/v/c/sock/docker.sock DOCKER_CONFIG=/private/tmp/ab808e/d/docker-config
D=/private/tmp/ab808e/d/docker/docker
W=/private/tmp/ab808w
P=/opt/autobyteus/server-package
BASE=autobyteus/autobyteus-server:1.5.16-beta.5
PLAIN='autobyteus/chrome-vnc@sha256:665ba198007c7d93d33e2ba61918413f7abf10a611bfcb78aef0a96b7ee66247'
grep -q "665ba198007c7d93d33e2ba61918413f7abf10a611bfcb78aef0a96b7ee66247" $W/autobyteus-server-ts/docker/system-level.json
$D pull -q "$PLAIN"
$D pull -q $BASE
# The workspace packages in the image's server package: <dir in the image> <source package folder>.
LIST=$($D run --rm --entrypoint sh $BASE -c "cd $P/node_modules/.pnpm && ls -d autobyteus-ts@file*/node_modules/autobyteus-ts @autobyteus+*@file*/node_modules/@autobyteus/* 2>/dev/null")
echo "workspace packages in the image:"; echo "$LIST"
RM="rm -rf $P/dist"
for d in $LIST; do RM="$RM $P/node_modules/.pnpm/$d/dist"; done
C=$($D create --entrypoint sh $BASE -c "$RM")
$D start -a $C
$D cp $W/autobyteus-server-ts/dist $C:$P/dist
for d in $LIST; do
  name=$(basename $d)
  src=$W/$name; [ "$name" = "autobyteus-ts" ] || src=$W/autobyteus-$name
  [ -d "$src/dist" ] || src=$W/$name
  test -d "$src/dist"
  $D cp "$src/dist" "$C:$P/node_modules/.pnpm/$d/dist"
  echo "copied $src/dist"
done
$D commit --change 'ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]' --change 'CMD []' $C ab808/autobyteus-server:t1 >/dev/null
$D rm $C >/dev/null
$D image inspect --format 'image {{.Id}} entrypoint {{json .Config.Entrypoint}}' ab808/autobyteus-server:t1
echo "node image built $(date)"
