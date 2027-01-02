#!/bin/sh
# usage: drive.sh <controlPort>   (re)start the step driver for an instance
[ -f <scratch>/desk/run/driver.pid ] && kill $(cat <scratch>/desk/run/driver.pid) 2>/dev/null
setsid sh -c 'echo $$ > <scratch>/desk/run/driver.pid; exec <home>/.nvm/versions/node/v22.23.2/bin/node <scratch>/desk/scripts/driver.mjs $1 <scratch>/desk/run/driver.sock' sh "$1" > <scratch>/desk/run/driver.log 2>&1 < /dev/null &
for i in $(seq 1 40); do grep -q ready <scratch>/desk/run/driver.log 2>/dev/null && exit 0; sleep 0.5; done; cat <scratch>/desk/run/driver.log; exit 1
