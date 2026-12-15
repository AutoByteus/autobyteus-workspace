/**
 * Test-only preload for a BUILT node (autobyteus-27, DEC-017): `NODE_OPTIONS=--import=<this file>` with
 * `KEYLESS_RELAY_UPSTREAM=http://127.0.0.1:<port>`. It passes the credential proxy host its two declared inputs that
 * reach outside the node: every provider relay's origin becomes that loopback listener, and the vault is replaced by a
 * synthetic non-secret made here, held in memory only, for the Anthropic API-key relay alone. No relay has a login
 * token. Nothing else changes: the built server, pairing, the peer channel, the relay handler and the forwarder are the
 * product's. No key is read from a vault, a database, a file or the environment.
 */
import { registerHooks } from "node:module";
import path from "node:path";

const upstream = process.env.KEYLESS_RELAY_UPSTREAM;
const HOST_MODULE = "/dist/credential-proxy/credential-proxy-host.js";

/** Only the node's own process: its children (tools, extension hosts) inherit the variable and are left alone. */
if (upstream && process.argv[1]?.endsWith(`${path.sep}dist${path.sep}app.js`)) {
  if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(upstream)) throw new Error("KEYLESS_RELAY_UPSTREAM must be a loopback origin");
  registerHooks({
    load(url, context, nextLoad) {
      if (!url.endsWith(HOST_MODULE)) return nextLoad(url, context);
      const original = JSON.stringify(`${url}?keyless-original`);
      const relays = JSON.stringify(new URL("./provider-relays/provider-relays.js", url).href);
      return {
        format: "module",
        shortCircuit: true,
        source: `
          import { randomUUID } from "node:crypto";
          import * as real from ${original};
          import { createProviderRelayTable, ProviderRelays } from ${relays};
          export * from ${original};
          const secret = "keyless-synthetic-" + randomUUID();
          const holds = (consumer) => consumer?.kind === "providerRelay" && consumer.relayId === "anthropic"
            && consumer.relayCredentialKind === "apiKey";
          const management = Object.freeze({
            getStatusForConsumer: async (consumer) => (holds(consumer) ? "CONFIGURED" : "NOT_CONFIGURED"),
            resolveForUse: async (consumer) => {
              if (!holds(consumer)) throw new Error("no synthetic value for this consumer");
              return { revealToTrustedConsumer: () => secret };
            },
          });
          const noLogin = async () => ({ kind: "missing" });
          export const createCredentialProxyHost = (input) => {
            process.stdout.write("RELAY_SEAM_APPLIED upstream=" + ${JSON.stringify(upstream)} + "\\n");
            return real.createCredentialProxyHost({
              ...input,
              relays: new ProviderRelays(createProviderRelayTable(() => ${JSON.stringify(upstream)})),
              management: () => management,
              logins: { readCodexLogin: noLogin, readGrokLogin: noLogin },
              loginTokensEnabled: () => false,
            });
          };
        `,
      };
    },
  });
}
