import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DesktopViewers,
  type DesktopAdmissionRequest,
  type DesktopViewer,
} from "../../../src/desktop-streams/desktop-viewers.js";

/** How each route asks (`api/websocket/node-desktop.ts`, `computer-desktop.ts`). */
const node = (mode: "view" | "control"): DesktopAdmissionRequest => ({ mode, logLabel: "node-desktop", tooManyReason: "NODE_DESKTOP_TOO_MANY_VIEWERS" });
const computer = (mode: "view" | "control"): DesktopAdmissionRequest =>
  ({ mode, logLabel: "computer-desktop", tooManyReason: "COMPUTER_DESKTOP_TOO_MANY_VIEWERS" });
const TOO_MANY = "too-many";

class FakeStream {
  closes: Array<{ code: number; reason: string }> = [];
  private listeners: Array<() => void> = [];
  close(close: { code: number; reason: string }) {
    this.closes.push(close);
    this.end();
  }
  onEnd(listener: () => void) {
    this.listeners.push(listener);
  }
  end() {
    for (const listener of this.listeners.splice(0)) listener();
  }
}

/** Viewers are the client identities the node access gate established for their upgrades. */
const phone = (deviceId: string): DesktopViewer => ({ kind: "phone", deviceId });
const owner: DesktopViewer = { kind: "owner", credentialId: "launch" };
const otherOwner: DesktopViewer = { kind: "owner", credentialId: "owncred_2" };

describe("DesktopViewers", () => {
  let viewers: DesktopViewers;

  beforeEach(() => {
    viewers = new DesktopViewers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("admits 4 streams node-wide and refuses the 5th", () => {
    for (const viewer of [owner, otherOwner, phone("a"), phone("b")]) {
      expect(viewers.admit(viewer, new FakeStream(), node("view"))).toBe("admitted");
    }
    expect(viewers.admit(owner, new FakeStream(), node("view"))).toEqual({ refused: TOO_MANY, limit: "node", openStreams: 4 });
    expect(viewers.admit(phone("c"), new FakeStream(), node("view"))).toEqual({ refused: TOO_MANY, limit: "node", openStreams: 4 });
  });

  it("admits 2 streams per phone and refuses its 3rd while other viewers still fit", () => {
    expect(viewers.admit(phone("a"), new FakeStream(), node("view"))).toBe("admitted");
    expect(viewers.admit(phone("a"), new FakeStream(), node("view"))).toBe("admitted");
    expect(viewers.admit(phone("a"), new FakeStream(), node("view"))).toEqual({ refused: TOO_MANY, limit: "phone", openStreams: 2 });
    expect(viewers.admit(phone("b"), new FakeStream(), node("view"))).toBe("admitted");
    expect(viewers.admit(owner, new FakeStream(), node("view"))).toBe("admitted");
  });

  it("counts owner viewers node-wide only", () => {
    expect(viewers.admit(owner, new FakeStream(), node("view"))).toBe("admitted");
    expect(viewers.admit(owner, new FakeStream(), node("view"))).toBe("admitted");
    expect(viewers.admit(owner, new FakeStream(), node("view"))).toBe("admitted");
    expect(viewers.admit(phone("a"), new FakeStream(), node("view"))).toBe("admitted");
    expect(viewers.admit(phone("a"), new FakeStream(), node("view"))).toEqual({ refused: TOO_MANY, limit: "node", openStreams: 4 });
  });

  it("logs each refusal with only its reason, limit, mode, viewer kind and counts (REQ-006)", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    viewers.admit(phone("a"), new FakeStream(), node("control"));
    viewers.admit(phone("a"), new FakeStream(), node("control"));
    viewers.admit(phone("a"), new FakeStream(), node("control"));
    viewers.admit(owner, new FakeStream(), node("view"));
    viewers.admit(owner, new FakeStream(), node("view"));
    viewers.admit(owner, new FakeStream(), node("view"));

    expect(info.mock.calls.map((call) => call[0])).toEqual([
      "[node-desktop] stream refused reason=NODE_DESKTOP_TOO_MANY_VIEWERS limit=phone mode=control viewer=phone open=2 max=2",
      "[node-desktop] stream refused reason=NODE_DESKTOP_TOO_MANY_VIEWERS limit=node mode=view viewer=owner open=4 max=4",
    ]);
    expect(info.mock.calls.flat().join(" ")).not.toMatch(/mra_|own_|deviceId|\ba\b/);
  });

  it("releases a place when a stream ends", () => {
    const streams = Array.from({ length: 4 }, () => new FakeStream());
    for (const stream of streams) viewers.admit(owner, stream, node("view"));
    expect(viewers.admit(owner, new FakeStream(), node("view"))).toHaveProperty("refused");
    streams[0]!.end();
    expect(viewers.admit(owner, new FakeStream(), node("view"))).toBe("admitted");

    const first = new FakeStream();
    const second = new FakeStream();
    const fresh = new DesktopViewers();
    fresh.admit(phone("a"), first, node("view"));
    fresh.admit(phone("a"), second, node("view"));
    first.end();
    expect(fresh.admit(phone("a"), new FakeStream(), node("view"))).toBe("admitted");
  });
  it("counts the node desktop's and every computer's streams together; each route logs its own refusal", () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    expect(viewers.admit(owner, new FakeStream(), node("view"))).toBe("admitted");
    expect(viewers.admit(owner, new FakeStream(), computer("control"))).toBe("admitted");
    expect(viewers.admit(owner, new FakeStream(), computer("view"))).toBe("admitted");
    expect(viewers.admit(phone("a"), new FakeStream(), node("view"))).toBe("admitted");
    expect(viewers.admit(owner, new FakeStream(), computer("view"))).toEqual({ refused: TOO_MANY, limit: "node", openStreams: 4 });
    expect(viewers.admit(owner, new FakeStream(), node("view"))).toEqual({ refused: TOO_MANY, limit: "node", openStreams: 4 });
    expect(info.mock.calls.map((call) => call[0])).toEqual([
      "[computer-desktop] stream refused reason=COMPUTER_DESKTOP_TOO_MANY_VIEWERS limit=node mode=view viewer=owner open=4 max=4",
      "[node-desktop] stream refused reason=NODE_DESKTOP_TOO_MANY_VIEWERS limit=node mode=view viewer=owner open=4 max=4",
    ]);
  });
});
