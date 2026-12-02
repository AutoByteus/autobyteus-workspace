# IMP-E4 trace: a peer request right after the peer restarts on the same port (autobyteus-685 E-4, FU-A4)

> **Corrected by E-9 (SR-014; see the last section).** The finding below, that alpha's client "does not reuse a stale
> socket", came from only 3 blocked trials per variant and is **wrong**. API/E2E's rerun (`API-F03`) and the E-9 run below
> show Node's global `fetch` failing in about half of the blocked trials.

## Question

RC-60's first delegation, seconds after RC-52 restarted beta on the same port, was refused "Node "beta-node" could not be
reached (fetch failed)" (Round A run 4, load 285–485). Does a client reuse a pooled keep-alive socket to the old peer
process, and which error does it get?

## The path in the RC file

alpha's peer client (`peer-client.ts` `fetchJson`: Node's global `fetch`, undici's global dispatcher) → the RC file's
`CapturingProxy` (`toBeta`, in the test process) → beta. The proxy forwards with `http.request` on Node's global agent,
which keeps sockets alive since Node 19. When its upstream request fails, the proxy destroys alpha's socket
(`upstream.on("error", … res.socket?.destroy())`), and alpha's `fetch` reports that as `fetch failed`.

Beta (Fastify 5) keeps idle connections open (its `keepAliveTimeout` is 72 s), so both hops can hold pooled sockets.

## Reproduction (deterministic, no machine load)

`peer-restart-trace.mjs` with `peer-restart-server.cjs`, which uses the server package's own Fastify with its defaults:

1. Start a peer and send once on each client, so each has a pooled socket.
2. Stop the peer and start a new one on the same port.
3. Send at once on each client, then once more.

Clients:
- `fetch`: alpha's client;
- `http`: `http.request` on the global agent, the proxy's client.

The peer goes away in one of two ways:
- `graceful`: SIGTERM, then `app.close()`;
- `kill`: SIGKILL.

Each way is also run with the client's event loop **blocked** from before the stop until the new peer listens. This is
the worst case of a starved client: it cannot have read the old socket's close before its next send. Each variant runs 3
times.

Run (node v22.23.1, loadavg 13.0): `peer-restart-trace.txt`; full facts in `peer-restart-trace.json`.

| Variant | `fetch` (alpha's peer client) | `http` global agent (the RC proxy) |
| --- | --- | --- |
| graceful | 3/3 ok, answered by the new process | 3/3 ok, new socket |
| kill | 3/3 ok, answered by the new process | 3/3 ok, new socket |
| graceful, client blocked | 3/3 ok, answered by the new process | **3/3 fail: `socket hang up` on the reused socket** |
| kill, client blocked | 3/3 ok, answered by the new process | **3/3 fail: `socket hang up` on the reused socket** |

In every variant the next request on both clients succeeds.

## Finding

- **alpha's peer client does not reuse a stale socket**, even in the worst case. No variant reproduces the product
  candidate. Following the design's branch 3, there is **no change to `peer-client.ts`** and no retry, and the product
  candidate is closed as **not reproduced**.
- **The RC file's proxy does reuse one** when it has not yet read the old socket's close. Its upstream request then fails
  with `socket hang up`, and the proxy closes alpha's connection, which alpha reports with exactly FU-A4's text,
  "could not be reached (fetch failed)".
- So the run-4 failure is consistent with the test's own proxy hop and is not proven. Round A kept no proxy outcome for
  that request.

## The test-side change

RC-60 now waits for beta to answer a signed peer request (`run-summaries`, as alpha signs it) sent **through the proxy**,
retried until beta answers, before its first delegation (`betaAnswersThroughProxy`). Its attempts are recorded in RC-60's
receipt (`answeredAfterRestart`).

**Possible follow-up for the designer, not made here:** the proxy could forward with `agent: false`, so it never pools.
That would remove the stale hop for every case after a restart, not only RC-60.

## E-9 (SR-014): the corrected result, and the connector's direct dispatcher

API/E2E reran this script (`evidence/api-e2e/API-F03-peer-restart-trace/`): 3 of 18 blocked trials failed on Node's
global `fetch` with `fetch failed [ECONNRESET]`. Branch 3 was withdrawn, and E-9 gives `PeerConnector`'s direct targets
one undici `Agent({ pipelining: 0 })`, with no keep-alive.

The script now has a third client, `connector`: the built server's `PeerConnector` direct target and its dispatcher, as
every peer sender sends. Run with `--rounds 12` (`peer-restart-trace-e9.txt` / `.json`; node v22.23.1, load about 27):

| Variant (12 trials each) | global `fetch` | `http` global agent | `connector` (E-9) |
| --- | --- | --- | --- |
| graceful | 0 failed | 0 failed | 0 failed |
| kill | 0 failed | 0 failed | 0 failed |
| graceful, client blocked | **6 failed** | **12 failed** | **0 failed** |
| kill, client blocked | **7 failed** | **12 failed** | **0 failed** |

- The connector's direct dispatcher passes all 24 blocked trials.
- In the same run, the global client fails 13 of 24 (`ECONNRESET`), so the script does reproduce the problem.
- In every trial, the next request on every client succeeds.
