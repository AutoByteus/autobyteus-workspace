#!/bin/sh
# SD-03: two processes on one per-call SQLite file (as ApplicationPlatformStateStore opens platform.sqlite):
# a "host" writer committing short BEGIN IMMEDIATE transactions back to back, and a "command" alternating reads and writes.
# Run with the node:sqlite busy timeout 0 (today) and 5000 ms (proposed), same timeout on both sides.
cd "$(dirname "$0")"
for T in 0 5000; do
  rm -f p.db p.db-journal
  node -e "const{DatabaseSync}=require('node:sqlite');const d=new DatabaseSync('p.db');d.exec('CREATE TABLE journal(id INTEGER PRIMARY KEY, v TEXT); CREATE TABLE config(k TEXT PRIMARY KEY, v TEXT)');d.close()" 2>/dev/null
  node sd03-host-writer.mjs p.db 6000 $T 2>/dev/null &
  sleep 0.3; node sd03-command-client.mjs p.db 200 $T 2>/dev/null; wait
done
