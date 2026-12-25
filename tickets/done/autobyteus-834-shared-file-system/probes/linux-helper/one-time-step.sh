#!/bin/sh
# Prototype: what the shown command does, run once with sudo: sudo sh -c '<this>' with the file's checksum in the command itself.
# usage: one-time-step.sh <helper file> <sha256> <user>
set -eu
to=/usr/local/lib/autobyteus-files; install -d -o root -g root -m 755 $to /Volumes /Volumes/autobyteus-files
install -o root -g root -m 600 "$1" $to/helper.new                       # first a root-owned copy
echo "$2  $to/helper.new" | sha256sum -c --quiet - || { rm -f $to/helper.new; echo "the file was changed" >&2; exit 1; }
chmod 755 $to/helper.new; mv $to/helper.new $to/helper
printf '%s ALL=(root) NOPASSWD: %s/helper\n' "$3" "$to" > $to/rule; visudo -cqf $to/rule; install -o root -g root -m 440 $to/rule /etc/sudoers.d/autobyteus-files; rm $to/rule
install -d -o "$3" -m 755 /Volumes/autobyteus-files/.skills
