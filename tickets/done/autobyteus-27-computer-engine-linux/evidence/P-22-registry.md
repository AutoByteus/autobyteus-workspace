# P-22 · autobyteus-27 · 2026-12-13 UTC · Linux SD

**Question.** Could this Linux host reach the specific public manifest endpoint after API-11c? Does the reported error show what failed in the guest? Not an acceptance test, a new VM, a guest connectivity probe or a retry of the pull. No automated retry.

## Measured from the retained evidence

[API-11c result](API-linux/API-11c-results.txt) at W 30f3d643c5. Read the first object only, from this ticket:

```sh
python3 - <<'PY'
from pathlib import Path
import json
s=Path("evidence/API-linux/API-11c-results.txt").read_text()
m=json.JSONDecoder().raw_decode(s[s.index('{'):])[0]['message']
print('Length:',len(m),len(m.split(': ',1)[1]),repr(m[-10:]))
PY
```

```text
Length: 346 300 '7ee66247":'
```

**Read, not a reconstruction of omitted bytes.** W `autobyteus-server-ts/docker/system-level.json`:4 and `src/computers/computer-images.ts`:9–22 yield this exact digest and repository; `computer-temporary.ts`:175–182 ensures preparation before starting the container. `computer-docker.ts`:166–222 uses the guest engine socket's POST /images/create. The stream error or non-200 body message reaches `computer-image-pulls.ts`:29–38 where the generic refusal shows at most the first 300 characters; the non-JSON fallback also has a 300-character bound at `computer-docker.ts`:55–61. Thus the public message exhausted the allowance precisely at the colon. This is not a trace of a named DNS, transport, TLS, authorization, registry or disk error, or evidence that the upstream returned more text. The computer source files and pin are unchanged from 631ac539d6.

## Measured on the Linux host after disposal

Separate read-only SD investigation in response to the founder's network questions under L27. One HTTPS HEAD of the required URL only, clean process, normal TLS verification, no Docker, account, token request, redirect, body, download, cache, scratch, extra service or guest. Only timing, verification, status and challenge booleans retained.

```sh
set -o pipefail
date -u +%FT%TZ
env -i PATH=/usr/bin:/bin LC_ALL=C /usr/bin/curl -q -sS -I --proto '=https' --retry 0 --max-time 30 --output /dev/null -w 'http=%{http_code} verify=%{ssl_verify_result} lookup=%{time_namelookup} tcp=%{time_connect} tls=%{time_appconnect} total=%{time_total} redirects=%{num_redirects} challenge=%header{www-authenticate}\n' 'https://registry-1.docker.io/v2/autobyteus/chrome-vnc/manifests/sha256:665ba198007c7d93d33e2ba61918413f7abf10a611bfcb78aef0a96b7ee66247' | awk -F ' challenge=' '{print $1,"bearer_challenge=" ($2 ~ /^Bearer / ? "yes":"no"),"repo_pull=" (index($2,"repository:autobyteus/chrome-vnc:pull") ? "yes":"no")}'
rc=$?; echo rc=$rc; exit "$rc"
```

```text
2026-12-13T07:11:21Z
http=401 verify=0 lookup=0.010620 tcp=0.124468 tls=0.243337 total=0.361784 redirects=0 bearer_challenge=yes repo_pull=yes
rc=0
```

This host received Docker Hub's [registry authentication challenge](https://docs.docker.com/reference/api/registry/auth/) at that instant. It establishes resolution, connection, verified HTTPS and a registry response from here, not access to the manifest or layers, guest connectivity, the earlier state, or stability. No 401 was observed in the guest failure evidence. No second external check. Only the pinned guest pull and real desktop use can prove that path.

## Observation references for the next focused check

- [Node v22.23.2 HTTP client](https://github.com/nodejs/node/blob/v22.23.2/lib/_http_client.js#L711-L734): the response channel supplies request/response before dispatch of the response callback. Line 249 preserves socketPath. A test-only subscriber in the isolated built server process can narrowly match the exact owned socket, method and path, then observe already-consumed chunks via a secondary listener registered from the request's response event **after** the real handler. No stream replacement, mutation, extra request or production edit. Verify it works with inert inputs first. No raw messages in records.
- [systemd Unit properties](https://www.freedesktop.org/software/systemd/man/latest/org.freedesktop.systemd1.html): ConditionResult is aggregate. The read-only Conditions tuples record name, trigger, negation, parameter and status. Negative means unmet, zero untested. Distinguish the configured path from an actual unmet check on this boot. The original guest is gone; a new observation concerns only its own run.
