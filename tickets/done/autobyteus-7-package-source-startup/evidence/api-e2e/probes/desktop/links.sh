#!/bin/sh
# usage: links.sh <data-root> : the skill links in that root's temp workspace
for l in $(find $1/server-data/temp_workspace -type l); do echo "  $l -> $(readlink $l)"; done | sed -e "s|<scratch>|<scratch>|g"
