set -e
export DOCKER_HOST=unix:///private/tmp/a801/helper/v/c/sock/docker.sock DOCKER_CONFIG=/private/tmp/a801/helper/d/docker-config
D=/private/tmp/a801/helper/d/docker/docker
W=/private/tmp/a801w
P=/opt/autobyteus/server-package
BASE=autobyteus/autobyteus-server:1.5.17
PLAIN='autobyteus/chrome-vnc@sha256:665ba198007c7d93d33e2ba61918413f7abf10a611bfcb78aef0a96b7ee66247'
grep -q "665ba198007c7d93d33e2ba61918413f7abf10a611bfcb78aef0a96b7ee66247" $W/autobyteus-server-ts/docker/system-level.json
$D pull -q "$PLAIN"
$D pull -q $BASE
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
$D commit --change 'ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]' --change 'CMD []' $C ab801/autobyteus-server:t1 >/dev/null
$D rm $C >/dev/null
$D image inspect --format 'image {{.Id}} entrypoint {{json .Config.Entrypoint}}' ab801/autobyteus-server:t1
echo "node image built $(date)"
set -e
export DOCKER_HOST=unix:///private/tmp/a801/helper/v/c/sock/docker.sock DOCKER_CONFIG=/private/tmp/a801/helper/d/docker-config
D=/private/tmp/a801/helper/d/docker/docker
for n in 1 2; do
  TAG=ab801/autobyteus-server:1.5.17-skl$n
  C=$($D create --entrypoint sh ab801/autobyteus-server:t1 -c "printf '{\n  \"version\": \"1.5.17-skl$n\"\n}\n' > /opt/autobyteus/server-package/dist/release-identity.json")
  $D start -a $C
  $D commit --change 'ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]' --change 'CMD []' $C $TAG >/dev/null
  $D rm $C >/dev/null
  $D run --rm --entrypoint cat $TAG /opt/autobyteus/server-package/dist/release-identity.json
done
$D save -o /private/tmp/a801/node-images.tar ab801/autobyteus-server:1.5.17-skl1 ab801/autobyteus-server:1.5.17-skl2
ls -la /private/tmp/a801/node-images.tar
echo "saved $(date)"
