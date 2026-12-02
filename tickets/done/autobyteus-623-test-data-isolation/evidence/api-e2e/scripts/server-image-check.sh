#!/bin/bash
set -euo pipefail
# DEC-012 use 3 (REQ-012/AC-010 on the image): plain `docker run` on a throwaway volume, never the launcher.
# The released image (local, not created here) writes the data as the released launcher configured it (DB_TYPE=sqlite);
# an older installation's location lines are added to the data folder's .env and a marker table to production.db;
# then this branch's image starts on the same volume without DB_TYPE. Everything created is named api623-* and removed.
REL=autobyteus/autobyteus-server:1.5.15-beta.7; NEW=api623-server:a28445e787; VOL=api623-data
PORT=$(python3 -c "import socket;s=socket.socket();s.bind(('127.0.0.1',0));print(s.getsockname()[1])")
D=/home/autobyteus/data
cleanup() { docker rm -f api623-released-seed api623-server-check >/dev/null 2>&1 || true; docker volume rm "$VOL" >/dev/null 2>&1 || true; echo "cleanup: api623 containers and volume removed"; }
trap cleanup EXIT
healthy() { for i in $(seq 1 90); do if curl -sf "http://127.0.0.1:$PORT/rest/health" >/dev/null; then echo "healthy after $((i*2)) s"; return 0; fi; sleep 2; done; echo "NOT healthy"; docker logs "$1" 2>&1 | tail -20; return 1; }
facts() { # names and sizes only
  echo "container env names: $(docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' "$1" | cut -d= -f1 | grep -E '^(DB_|DATABASE|APP_ENV|AUTOBYTEUS_(DATA|MEMORY|LOG)_)' | sort | tr '\n' ' ')"
  echo "data .env keys: $(docker exec "$1" sh -c "cut -d= -f1 $D/.env 2>/dev/null | tr '\n' ' '")"
  echo "db folder: $(docker exec "$1" sh -c "ls -1 $D/db | tr '\n' ' '")"
  echo "production.db: $(docker exec "$1" sh -c "stat -c '%i inode, %s bytes' $D/db/production.db")"
  echo "marker: $(docker exec "$1" node --experimental-sqlite -e "const {DatabaseSync}=require('node:sqlite');const d=new DatabaseSync('$D/db/production.db');try{console.log(JSON.stringify(d.prepare('select note from api623_marker').all()))}catch(e){console.log('none: '+e.message)}" 2>/dev/null)"
}
run() { docker run -d --name "$1" -p "127.0.0.1:$PORT:8000" -v "$VOL:$D" -e AUTOBYTEUS_SERVER_PORT=8000 -e "AUTOBYTEUS_SERVER_HOST=http://localhost:$PORT" -e APP_ENV=production -e LOG_LEVEL=INFO "${@:2}" >/dev/null; }
docker volume create "$VOL" >/dev/null
echo "## 1. the released image writes the data, with DB_TYPE=sqlite as the released launcher passed it ($(date +%T))"
run api623-released-seed -e DB_TYPE=sqlite "$REL"
healthy api623-released-seed
docker exec api623-released-seed node --experimental-sqlite -e "const {DatabaseSync}=require('node:sqlite');const d=new DatabaseSync('$D/db/production.db');d.exec('create table if not exists api623_marker(note text)');d.prepare('insert into api623_marker values (?)').run('written while the released server ran')" 2>/dev/null
docker exec api623-released-seed sh -c "printf 'DB_TYPE=sqlite\nDATABASE_URL=file:$D/db/production.db\nAUTOBYTEUS_MEMORY_DIR=$D/memory\nAUTOBYTEUS_LOG_DIR=$D/logs\n' >> $D/.env"
facts api623-released-seed
docker stop api623-released-seed >/dev/null; docker rm api623-released-seed >/dev/null
echo "## 2. this branch's image on the same volume, without DB_TYPE ($(date +%T))"
run api623-server-check "$NEW"
healthy api623-server-check
facts api623-server-check
echo "starter/server lines: $(docker logs api623-server-check 2>&1 | grep -E '"starter":"server-started"|retir|Retir|DATABASE_URL|DB_TYPE' | head -5 | cut -c1-220 | tr '\n' '|')"
echo "## done $(date +%T)"
