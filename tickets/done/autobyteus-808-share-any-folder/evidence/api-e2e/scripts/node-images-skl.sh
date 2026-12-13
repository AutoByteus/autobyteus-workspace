#!/bin/bash
# autobyteus-808 SKL-10: two node images from ab808/autobyteus-server:t1 (this build's dists), each naming its tag's release in
# dist/release-identity.json, saved into one archive for the SKL suite's own engine (`docker load`).
set -e
export DOCKER_HOST=unix:///private/tmp/ab808e/v/c/sock/docker.sock DOCKER_CONFIG=/private/tmp/ab808e/d/docker-config
D=/private/tmp/ab808e/d/docker/docker
for n in 1 2; do
  TAG=ab808/autobyteus-server:1.5.16-skl$n
  C=$($D create --entrypoint sh ab808/autobyteus-server:t1 -c "printf '{\n  \"version\": \"1.5.16-skl$n\"\n}\n' > /opt/autobyteus/server-package/dist/release-identity.json")
  $D start -a $C
  $D commit --change 'ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]' --change 'CMD []' $C $TAG >/dev/null
  $D rm $C >/dev/null
  $D run --rm --entrypoint cat $TAG /opt/autobyteus/server-package/dist/release-identity.json
done
$D save -o /private/tmp/ab808t/node-images.tar ab808/autobyteus-server:1.5.16-skl1 ab808/autobyteus-server:1.5.16-skl2
ls -la /private/tmp/ab808t/node-images.tar
echo "saved $(date)"
