/**
 * Provider-call recorder for a BUILT server (`dist/app.js`) child process, loaded with
 * `NODE_OPTIONS=--import <this file>` and `PROVIDER_CALL_RECORDER_FILE=<absolute path>`.
 *
 * It wraps `globalThis.fetch` (the provider SDKs of the native runtime call it) and appends one JSON line per event to
 * the file: `{ event: "request", index, at, host, pathname, body }` when a POST with a JSON body leaves for a non-local
 * host, `{ event: "headers", index, at, status }` when its response headers arrive, and
 * `{ event: "end", index, at, status, stopReasons, toolUse, usage, errorBody }` when the response body has been read.
 * Headers are never recorded (they carry keys); query strings are dropped. Local requests pass through unrecorded.
 * Times are `Date.now()` of the server process (the same clock as the test on one host).
 */
import { appendFileSync } from "node:fs";

const file = process.env.PROVIDER_CALL_RECORDER_FILE;
const originalFetch = globalThis.fetch;
let counter = 0;
const write = (line) => { try { appendFileSync(file, `${JSON.stringify(line)}\n`); } catch { /* recording must never break a call */ } };
const isLocal = (host) => host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]";
const maxOf = (text, field) => {
  let max = null;
  for (const match of text.matchAll(new RegExp(`"${field}"\\s*:\\s*(\\d+)`, "g"))) max = Math.max(max ?? 0, Number(match[1]));
  return max;
};

if (file && typeof originalFetch === "function") {
  globalThis.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    let parsed = null;
    try { parsed = new URL(url); } catch { /* not absolute */ }
    const method = String(init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    if (!parsed || isLocal(parsed.hostname) || method !== "POST" || typeof init?.body !== "string") return originalFetch(input, init);
    let body;
    try { body = JSON.parse(init.body); } catch { return originalFetch(input, init); }
    const index = counter++;
    write({ event: "request", index, at: Date.now(), host: parsed.hostname, pathname: parsed.pathname, body });
    const response = await originalFetch(input, init);
    write({ event: "headers", index, at: Date.now(), status: response.status });
    response.clone().text().then((text) => {
      const stopReasons = [...new Set([...text.matchAll(/"(?:stop_reason|finish_reason)"\s*:\s*"([^"]+)"/g)].map((match) => match[1]))];
      write({
        event: "end", index, at: Date.now(), status: response.status, stopReasons,
        toolUse: /"type"\s*:\s*"tool_use"|"tool_calls"\s*:\s*\[\s*\{/.test(text),
        usage: { input: maxOf(text, "input_tokens") ?? maxOf(text, "prompt_tokens"), cacheRead: maxOf(text, "cache_read_input_tokens"),
          cacheWrite: maxOf(text, "cache_creation_input_tokens"), output: maxOf(text, "output_tokens") ?? maxOf(text, "completion_tokens") },
        errorBody: response.ok ? null : text.slice(0, 1500),
      });
    }, (error) => write({ event: "end", index, at: Date.now(), status: response.status, error: String(error) }));
    return response;
  };
}
