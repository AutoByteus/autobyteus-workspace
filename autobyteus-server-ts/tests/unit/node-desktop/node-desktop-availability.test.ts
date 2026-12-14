import { describe, expect, it } from "vitest";
import { resolveNodeDesktop } from "../../../src/node-desktop/node-desktop-availability.js";
import { STARTER_SOCKET_ENV } from "../../../src/node-update/starter-client.js";

describe("resolveNodeDesktop", () => {
  it("uses a private Unix socket only on a starter-run node", () => {
    const path = "/run/autobyteus/vnc.sock";
    const env = { AUTOBYTEUS_NODE_DESKTOP_SOCKET: path };
    expect(resolveNodeDesktop(env)).toBeNull();
    expect(resolveNodeDesktop({ ...env, [STARTER_SOCKET_ENV]: "/run/autobyteus/starter.sock" })).toEqual({ path });
  });
  it("is the node desktop at 127.0.0.1:5900 when the Docker starter runs this server", () => {
    expect(resolveNodeDesktop({ [STARTER_SOCKET_ENV]: "/run/autobyteus/starter.sock" }))
      .toEqual({ host: "127.0.0.1", port: 5900 });
  });

  it("is none for an embedded or development server (no starter socket)", () => {
    expect(resolveNodeDesktop({})).toBeNull();
    expect(resolveNodeDesktop({ [STARTER_SOCKET_ENV]: "" })).toBeNull();
  });
});
