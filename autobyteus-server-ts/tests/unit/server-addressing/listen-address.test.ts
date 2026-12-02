import { describe, expect, it } from "vitest";
import { hostPort, listensOn } from "../../../src/server-addressing/listen-address.js";

/** autobyteus-661, access codes: an address goes into a code only when the node really listens on it. */
describe("listensOn", () => {
  it("a node on 0.0.0.0 listens on every IPv4 address, not on IPv6 ones", () => {
    expect(listensOn("0.0.0.0", "100.69.112.78")).toBe(true);
    expect(listensOn("0.0.0.0", "192.168.2.124")).toBe(true);
    expect(listensOn("0.0.0.0", "fd7a:115c:a1e0::1")).toBe(false);
  });

  it("a node on :: listens on every address", () => {
    expect(listensOn("::", "192.168.2.124")).toBe(true);
    expect(listensOn("[::]", "fd7a:115c:a1e0::1")).toBe(true);
  });

  it("a node on loopback or a host name listens on no address another computer reaches", () => {
    for (const host of ["127.0.0.1", "::1", "localhost", "my-mac.local"]) {
      expect(listensOn(host, "192.168.2.124")).toBe(false);
      expect(listensOn(host, "100.69.112.78")).toBe(false);
    }
  });

  it("a node on one address listens on that address only", () => {
    expect(listensOn("192.168.2.124", "192.168.2.124")).toBe(true);
    expect(listensOn("192.168.2.124", "100.69.112.78")).toBe(false);
    expect(listensOn("FD7A:115C:A1E0::1", "fd7a:115c:a1e0::1")).toBe(true);
  });

  it("refuses an address that is not an IP", () => {
    expect(listensOn("0.0.0.0", "host.docker.internal")).toBe(false);
  });
});

describe("hostPort", () => {
  it("brackets an IPv6 host", () => {
    expect(hostPort("100.69.112.78", 29695)).toBe("100.69.112.78:29695");
    expect(hostPort("fd7a:115c:a1e0::1", 29695)).toBe("[fd7a:115c:a1e0::1]:29695");
  });
});
