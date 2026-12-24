#!/bin/bash
# Each computer's node answers the other at both of its addresses.
for pair in "b 100.64.0.1" "b 10.77.0.11" "a 100.64.0.2" "a 10.77.0.12"; do set -- $pair; printf '%s -> http://%s:29695/rest/remote-access/status: ' $1 $2; ip netns exec $1 curl -s -o /dev/null -w '%{http_code}\n' --max-time 4 http://$2:29695/rest/remote-access/status; done
