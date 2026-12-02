# RECONSTRUCTED (2026-12-02, API/E2E): the original /tmp/623-api/docker/docker-check.sh was deleted by my cleanup at
# ~11:07 CET, before the Solution Designer's stop message. This is its text as I wrote it in my session (verbatim from the
# session transcript), not a copy of the file. It was run with: bash /tmp/623-api/docker/docker-check.sh, at 10:55 CET.
#!/bin/bash
# autobyteus-623 API-623-07: a Docker node made by the RELEASED launcher (fb5ee68322, with -e DB_TYPE=sqlite) and the released
# image 1.5.15-beta.7, then upgraded by THIS commit's launcher to this commit's image. Test-owned node, state, volumes and HOME.
# A shim in front of docker skips `docker pull` for an image that is already local (the new image is local only); every other
# docker command is the real one.
set -u
R=/tmp/623-api; D=$R/docker; NODE=api623dock; NEW=api623/autobyteus-server:a28445e787; OLD=autobyteus/autobyteus-server:1.5.15-beta.7
REAL=$(command -v docker)
rm -rf $D/bin $D/state $D/shared $D/home; mkdir -p $D/bin $D/state $D/shared $D/home
cat > $D/bin/docker <<SHIM
#!/bin/bash
if [ "\$1" = pull ] && "$REAL" image inspect "\$2" >/dev/null 2>&1; then echo "[api623 test shim] \$2 is local; not pulled"; exit 0; fi
exec "$REAL" "\$@"
SHIM
chmod +x $D/bin/docker
E() { env -i PATH="$D/bin:$PATH:/usr/sbin:/sbin" HOME="$D/home" USER="$USER" TMPDIR="$TMPDIR" LANG=en_US.UTF-8 DOCKER_HOST=unix:///Users/normy/.docker/run/docker.sock AUTOBYTEUS_DOCKER_STATE_DIR="$D/state" AUTOBYTEUS_DOCKER_SHARED_WORKSPACE_DIR="$D/shared" "$@"; }
case "$D/state" in "$HOME"/.autobyteus*) echo "refusing: state under ~/.autobyteus"; exit 1;; esac
state() { grep "^$1=" $D/state/nodes/$NODE.env | cut -d= -f2-; }
healthy() { local port; port=$(state BACKEND_PORT); for i in $(seq 1 90); do curl -sf "http://127.0.0.1:$port/rest/health" >/dev/null && { echo "healthy on $port after ${i}x2s"; return 0; }; sleep 2; done; echo "NOT healthy on $port"; return 1; }
facts() { # names only: container env, the data folder's .env keys, the db folder, the marker
  local c; c=$(state CONTAINER_NAME); local data; data=$(docker inspect --format '{{range .Mounts}}{{if eq .Destination "/home/autobyteus/data"}}{{.Destination}}{{end}}{{end}}' $c)
  echo "image: $(docker inspect --format '{{.Config.Image}}' $c)"
  echo "container env names: $(docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' $c | cut -d= -f1 | grep -E 'DB_|DATABASE|AUTOBYTEUS_(DATA|MEMORY|LOG)|APP_ENV' | sort | tr '\n' ' ')"
  echo "data mount: ${data:-<none>}"
  echo "data .env keys: $(docker exec $c sh -c 'cut -d= -f1 /home/autobyteus/data/.env 2>/dev/null' | tr '\n' ' ')"
  echo "db folder: $(docker exec $c sh -c 'ls -l /home/autobyteus/data/db 2>&1' | awk 'NR>1{print $5, $NF}' | tr '\n' ';')"
  echo "marker: $(docker exec $c node --experimental-sqlite -e "const {DatabaseSync}=require('node:sqlite');const d=new DatabaseSync('/home/autobyteus/data/db/production.db');try{console.log(JSON.stringify(d.prepare('select note from api623_marker').all()))}catch(e){console.log('none: '+e.message)}" 2>/dev/null)"
}
echo "## 1. released launcher + released image $(date +%T)"
E bash $R/base/scripts/public/docker/autobyteus-docker.sh new-container --name $NODE --image $OLD > $D/step1.log 2>&1; echo "new-container exit $?"; tail -3 $D/step1.log
healthy; facts
C=$(state CONTAINER_NAME)
echo "## marker and an older installation's location lines in the data .env $(date +%T)"
docker exec $C node --experimental-sqlite -e "const {DatabaseSync}=require('node:sqlite');const d=new DatabaseSync('/home/autobyteus/data/db/production.db');d.exec('create table if not exists api623_marker(note text)');d.prepare('insert into api623_marker values (?)').run('written by the released server data, api623')" 2>/dev/null; echo "marker written: $?"
docker exec $C sh -c 'printf "DB_TYPE=sqlite\nDATABASE_URL=file:/home/autobyteus/data/db/production.db\n" >> /home/autobyteus/data/.env'
facts
echo "## 2. this commit's launcher: upgrade --all to this commit's image $(date +%T)"
E bash $R/clone/scripts/public/docker/autobyteus-docker.sh upgrade --all --image $NEW > $D/step2.log 2>&1; echo "upgrade exit $?"; tail -3 $D/step2.log
healthy; facts
docker logs $(state CONTAINER_NAME) 2>&1 | grep -iE 'refus|retired|DATABASE_URL|DB_TYPE|migrat.*fail|error' | head -8
echo "## done $(date +%T)"
