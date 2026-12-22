// Temporary (CR-017): in the built server and every Node program it starts, refuse a connection or name lookup outside
// loopback before it happens, and write its host down. Loopback connections are counted, so an empty list means something.
import fs from "node:fs";
import net from "node:net";
import { createRequire, syncBuiltinESMExports } from "node:module";
const file = process.env.OUTSIDE_RECORDER_FILE;
const program = (process.argv[1] ?? "?").split("/").slice(-1)[0];
const local = (host) => !host || host === "localhost" || host === "::1" || host.startsWith("127.") || host === "0.0.0.0" || host === "::";
const note = (kind, host) => fs.appendFileSync(file, `${kind} ${program} ${host}\n`);
note("START", "-");
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args) {
  const first = Array.isArray(args[0]) ? args[0][0] : args[0];
  const options = typeof first === "object" && first ? first : { port: first, host: typeof args[1] === "string" ? args[1] : undefined };
  if (options.path && !options.port) return connect.apply(this, args);
  if (local(options.host)) { note("LOOPBACK", "-"); return connect.apply(this, args); }
  note("OUTSIDE", options.host);
  process.nextTick(() => this.destroy(new Error("outside connection refused by the recorder")));
  return this;
};
const dns = createRequire(import.meta.url)("node:dns");
const lookup = dns.lookup;
dns.lookup = (host, ...rest) => {
  if (local(host)) return lookup(host, ...rest);
  note("LOOKUP", host);
  process.nextTick(() => rest.at(-1)(new Error("lookup refused by the recorder")));
};
syncBuiltinESMExports();
