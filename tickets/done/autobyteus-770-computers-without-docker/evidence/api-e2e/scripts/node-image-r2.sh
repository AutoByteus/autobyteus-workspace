#!/bin/bash
# Round 2: pulls the plain image and the release base into the shared test engine, then builds the node image
# ab770/autobyteus-server:t1 from this build's dists (TESTING.md Computers; EV/node-image.txt for round 1).
set -e
export DOCKER_HOST=unix:///private/tmp/ab770e/vm/c/sock/docker.sock DOCKER_CONFIG=/private/tmp/ab770e/data/docker-config
D=/private/tmp/ab770e/data/docker/docker
W=/private/tmp/ab770w
P=/opt/autobyteus/server-package
TS=$P/node_modules/.pnpm/autobyteus-ts@file+autobyteus-ts_@modelcontextprotocol+sdk@1.32.1_zod@4.3.6__ws@8.22.0/node_modules/autobyteus-ts/dist
SC=$P/node_modules/.pnpm/@autobyteus+application-sdk-contracts@file+autobyteus-application-sdk-contracts/node_modules/@autobyteus/application-sdk-contracts/dist
$D pull -q 'autobyteus/chrome-vnc@sha256:665ba198007c7d93d33e2ba61918413f7abf10a611bfcb78aef0a96b7ee66247'
$D pull -q autobyteus/autobyteus-server:1.5.16-beta.3
C=$($D create --entrypoint sh autobyteus/autobyteus-server:1.5.16-beta.3 -c "rm -rf $P/dist $TS $SC")
$D start -a $C
$D cp $W/autobyteus-server-ts/dist $C:$P/dist
$D cp $W/autobyteus-ts/dist $C:$TS
$D cp $W/autobyteus-application-sdk-contracts/dist $C:$SC
$D commit --change 'ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]' --change 'CMD []' $C ab770/autobyteus-server:t1
$D rm $C >/dev/null
$D image inspect --format 'image {{.Id}} entrypoint {{json .Config.Entrypoint}}' ab770/autobyteus-server:t1
echo "node image built $(date)"
