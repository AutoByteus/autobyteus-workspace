/**
 * autobyteus-581 F-1 (API-E01): a fresh computer node hands out its setup code a moment before its published port
 * takes connections. `connect` waits for the port to answer, then exchanges the code exactly once.
 * autobyteus-661 AR-001: `pair` has the computer's node make a grant, then pairs with it, saving it marked `computer`
 * (the node keeps the first of the host's addresses that answers it, contract §2). Dummy values only.
 * autobyteus-808 DS-012: the setup code is read with its expiry (an access code's parts); a start that ended stops the
 * waits at once (C-B); `waitUntilAnswering` follows a node rebuilt on a new port; the peer gets the name it is given.
 * autobyteus-27 SR-036: a computer's node that reaches this node at none of its addresses is asked again with the same
 * grant, up to 3 attempts, 2 s apart; every other refusal fails at once; the start's signal ends a pause at once.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ComputerPairing, ComputerPairingError } from "../../../src/computers/computer-pairing.js";
import { RemoteCollaborationSettingsError } from "../../../src/remote-collaboration/domain/remote-collaboration-settings-error.js";

const warn = vi.hoisted(() => vi.fn());
vi.mock("../../../src/logging/server-app-logger.js", () => ({ createServerLogger: () => ({ warn }) }));

const BASE = "http://127.0.0.1:47581";

const execResult = (stdout: string, exitCode = 0) => ({ exitCode, stdout, stderr: "", truncated: false, timedOut: false });

const pairingWith = (fetchImpl: typeof fetch, overrides: { exec?: ReturnType<typeof vi.fn>; pair?: ReturnType<typeof vi.fn> } = {}) => new ComputerPairing({
  docker: {
    exec: overrides.exec ?? vi.fn(async () => execResult(JSON.stringify({ setupCode: "setup-code-1", expiresAt: "2026-12-07T12:30:00.000Z" }))),
    copyInto: vi.fn(), makeDirectory: vi.fn(),
  } as never,
  pairing: { pair: overrides.pair ?? vi.fn() } as never,
  discovery: { listAvailableAgents: vi.fn() } as never,
  hostNodeId: async () => "srv_host_000000000000000000000000000000",
  fetch: fetchImpl,
});

const dropped = () => Object.assign(new TypeError("fetch failed"), { cause: { code: "UND_ERR_SOCKET" } });

describe("ComputerPairing.connect", () => {
  it("asks the health route again after a dropped connection, then exchanges the setup code once", async () => {
    const calls: string[] = [];
    let healthAttempts = 0;
    const fetchImpl = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const target = String(url);
      calls.push(`${init?.method ?? "GET"} ${target.slice(BASE.length)}`);
      if (target.endsWith("/rest/health")) {
        healthAttempts += 1;
        if (healthAttempts === 1) throw dropped();
        return new Response(JSON.stringify({ status: "ok" }), { status: 200 });
      }
      expect(JSON.parse(String(init?.body))).toEqual({ setupCode: "setup-code-1", desktopName: "computer host" });
      return new Response(JSON.stringify({ credential: "owner-credential" }), { status: 201 });
    }) as unknown as typeof fetch;

    const session = await pairingWith(fetchImpl).connect("cmp_1", BASE, Date.now() + 60_000);

    expect(session.baseUrl).toBe(BASE);
    expect(calls).toEqual(["GET /rest/health", "GET /rest/health", "POST /rest/node-access/setup-exchanges"]);
  });

  it("refuses with COMPUTER_START_FAILED when the port never answers before the deadline, without exchanging", async () => {
    const fetchImpl = vi.fn(async (url: string | URL | Request) => {
      if (String(url).endsWith("/rest/health")) throw dropped();
      throw new Error("the setup code must not be exchanged");
    }) as unknown as typeof fetch;

    const refused = await pairingWith(fetchImpl).connect("cmp_1", BASE, Date.now() + 300).catch((error: unknown) => error);

    expect(refused).toBeInstanceOf(ComputerPairingError);
    expect(refused).toMatchObject({ code: "COMPUTER_START_FAILED" });
    expect(vi.mocked(fetchImpl).mock.calls.every(([url]) => String(url).endsWith("/rest/health"))).toBe(true);
  });
});

describe("ComputerPairing.readSetupCode and the waits' signal (autobyteus-808)", () => {
  it("answers the setup code with its expiry, asking again while the node answers nothing usable", async () => {
    const exec = vi.fn()
      .mockResolvedValueOnce(execResult("", 1))
      .mockResolvedValueOnce(execResult("not json"))
      .mockResolvedValueOnce(execResult(JSON.stringify({ setupCode: "setup-code-2" })))
      .mockResolvedValueOnce(execResult(JSON.stringify({ setupCode: "setup-code-2", expiresAt: "2026-12-07T12:30:00.000Z" })));
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    try {
      const reading = pairingWith(vi.fn() as never, { exec }).readSetupCode("cmp_1", Date.now() + 60_000);
      await vi.runAllTimersAsync();
      expect(await reading).toEqual({ setupCode: "setup-code-2", expiresAt: "2026-12-07T12:30:00.000Z" });
    } finally {
      vi.useRealTimers();
    }
    expect(exec).toHaveBeenCalledTimes(4);
  });

  it("an aborted signal ends the setup-code and health waits with its reason", async () => {
    const ended = new AbortController();
    ended.abort("user");
    const exec = vi.fn();
    await expect(pairingWith(vi.fn() as never, { exec }).readSetupCode("cmp_1", Date.now() + 60_000, ended.signal)).rejects.toBe("user");
    expect(exec).not.toHaveBeenCalled();
    const fetchImpl = vi.fn(async () => { throw dropped(); }) as unknown as typeof fetch;
    await expect(pairingWith(fetchImpl).waitUntilAnswering(BASE, Date.now() + 60_000, ended.signal)).rejects.toBe("user");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("waitUntilAnswering returns once the node answers at its new port", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 })) as unknown as typeof fetch;
    await expect(pairingWith(fetchImpl).waitUntilAnswering("http://127.0.0.1:50001", Date.now() + 60_000)).resolves.toBeUndefined();
    expect(vi.mocked(fetchImpl).mock.calls[0]![0]).toBe("http://127.0.0.1:50001/rest/health");
  });
});

describe("ComputerPairing.pair (autobyteus-661 AR-001)", () => {
  const session = (graphql: ReturnType<typeof vi.fn>) => ({ baseUrl: BASE, graphql }) as never;

  it("has the computer's node grant an own pair named `host`, then pairs with it at its published port, marked computer", async () => {
    const graphql = vi.fn(async () => ({ createPairingGrant: { grant: "grant-1" } }))
    const exec = vi.fn();
    const pair = vi.fn(async () => ({ state: "paired", peer: { nodeId: "srv_computer", computer: true } }));
    await expect(pairingWith(vi.fn() as never, { exec, pair }).pair(session(graphql), "cmp_1")).resolves.toBe("srv_computer");
    expect(graphql).toHaveBeenCalledWith('mutation($host: String!) { createPairingGrant(relation: "own", forNodeId: $host, nameForAsker: "host") { grant } }',
      { host: "srv_host_000000000000000000000000000000" });
    expect(pair).toHaveBeenCalledWith({ address: BASE, grant: "grant-1", name: "cmp_1", computer: true });
    expect(exec).not.toHaveBeenCalled();
    // A kept computer's peer is named as the user named it.
    await pairingWith(vi.fn() as never, { exec, pair }).pair(session(graphql), "Books");
    expect(pair).toHaveBeenLastCalledWith({ address: BASE, grant: "grant-1", name: "Books", computer: true });
  });

  it("refuses COMPUTER_START_FAILED when the computer's node gives no grant or refuses the pair (it reaches the host at none of its addresses)", async () => {
    await expect(pairingWith(vi.fn() as never).pair(session(vi.fn(async () => { throw new Error("NODE_ROUTE_NOT_PERMITTED"); })), "cmp_1"))
      .rejects.toMatchObject({ code: "COMPUTER_START_FAILED", message: expect.stringContaining("NODE_ROUTE_NOT_PERMITTED") });
    const graphql = vi.fn(async () => ({ createPairingGrant: { grant: "grant-1" } }));
    const refusing = vi.fn(async () => { throw new Error("This node reaches the asking node at none of the addresses it gave."); });
    await expect(pairingWith(vi.fn() as never, { pair: refusing }).pair(session(graphql), "cmp_1"))
      .rejects.toMatchObject({ code: "COMPUTER_START_FAILED", message: expect.stringContaining("none of the addresses") });
  });
});

describe("ComputerPairing.pair: a computer's node that misses this node (autobyteus-27 SR-036)", () => {
  const PAUSE_MS = 2_000;
  const MISSED = "This node reaches the asking node at none of the addresses it gave: "
    + "http://host.docker.internal:8000 could not be reached: it did not answer in time.";
  const INPUT = { address: BASE, grant: "grant-1", name: "Books", computer: true };
  const PAIRED = { state: "paired", peer: { nodeId: "srv_computer", computer: true } };
  const granting = () => vi.fn(async () => ({ createPairingGrant: { grant: "grant-1" } }));
  const session = (graphql = granting()) => ({ baseUrl: BASE, graphql }) as never;
  /** What `PeerPairing.pair` throws when the computer's node refuses the pair message with `refusedCode`. */
  const refusedWith = (refusedCode: string, message = "refused") =>
    new RemoteCollaborationSettingsError("PEER_PAIRING_REFUSED", message, { address: BASE, refusedCode });
  const missing = () => vi.fn(async () => { throw refusedWith("PAIR_ADDRESS_UNREACHABLE", MISSED); });
  const pairWith = (pair: ReturnType<typeof vi.fn>, graphql = granting(), signal?: AbortSignal) =>
    pairingWith(vi.fn() as never, { pair }).pair(session(graphql), "Books", signal);
  const attempt = (n: number, reason: string) => [`Computer Books pairing attempt ${n}/3 refused: ${reason}`];

  beforeEach(() => { warn.mockClear(); vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }); });
  afterEach(() => vi.useRealTimers());

  it("asks again after a 2 s pause with the same grant, and pairs on the second attempt", async () => {
    const graphql = granting();
    const pair = vi.fn().mockRejectedValueOnce(refusedWith("PAIR_ADDRESS_UNREACHABLE", MISSED)).mockResolvedValueOnce(PAIRED);
    const pairing = pairWith(pair, graphql);
    await vi.advanceTimersByTimeAsync(PAUSE_MS - 1);
    expect(pair).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    await expect(pairing).resolves.toBe("srv_computer");
    expect(graphql).toHaveBeenCalledTimes(1);
    expect(pair.mock.calls).toEqual([[INPUT], [INPUT]]);
    expect(warn.mock.calls).toEqual([attempt(1, MISSED)]);
  });

  it("gives up after 3 attempts with the reasons, each attempt logged", async () => {
    const pair = missing();
    const outcome = pairWith(pair).catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(2 * PAUSE_MS);
    await expect(outcome).resolves.toMatchObject({ code: "COMPUTER_START_FAILED", message: `The computer's node could not pair with this node: ${MISSED}` });
    expect(pair.mock.calls).toEqual([[INPUT], [INPUT], [INPUT]]);
    expect(warn.mock.calls).toEqual([attempt(1, MISSED), attempt(2, MISSED), attempt(3, MISSED)]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([
    ["an invalid grant", () => Promise.reject(refusedWith("PAIRING_GRANT_INVALID"))],
    ["a key conflict", () => Promise.reject(refusedWith("PEER_KEY_CONFLICT"))],
    ["a refusal without a code", () => Promise.reject(new RemoteCollaborationSettingsError("PEER_PAIRING_REFUSED", "refused", { address: BASE }))],
    ["another node answering", () => Promise.reject(new RemoteCollaborationSettingsError("PEER_IDENTITY_MISMATCH", "refused", { address: BASE }))],
    ["the computer's node not answering", () => Promise.reject(new RemoteCollaborationSettingsError("PEER_UNREACHABLE", "refused", { reason: "timeout", address: BASE }))],
    ["any other error", () => Promise.reject(new Error("refused"))],
  ])("does not ask again after %s", async (_label, answer) => {
    const pair = vi.fn(answer);
    await expect(pairWith(pair)).rejects.toMatchObject({ code: "COMPUTER_START_FAILED", message: "The computer's node could not pair with this node: refused" });
    expect(pair).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls).toEqual([attempt(1, "refused")]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("an abort during the pause ends it at once with its reason, with no further attempt", async () => {
    const pair = missing();
    const start = new AbortController();
    const outcome = pairWith(pair, granting(), start.signal).catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(PAUSE_MS / 2);
    expect(vi.getTimerCount()).toBe(1);
    start.abort("user");
    // No timer is advanced: the abort alone ends the wait.
    await expect(outcome).resolves.toBe("user");
    expect(vi.getTimerCount()).toBe(0);
    expect(pair).toHaveBeenCalledTimes(1);
  });

  it("an abort during an attempt does not cut it short: its miss ends the start before a pause; its pairing stands", async () => {
    const missedStart = new AbortController();
    const miss = vi.fn(async () => { missedStart.abort("engine"); throw refusedWith("PAIR_ADDRESS_UNREACHABLE", MISSED); });
    await expect(pairWith(miss, granting(), missedStart.signal)).rejects.toBe("engine");
    expect(miss).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
    const pairedStart = new AbortController();
    const answer = vi.fn(async () => { pairedStart.abort("engine"); return PAIRED; });
    await expect(pairWith(answer, granting(), pairedStart.signal)).resolves.toBe("srv_computer");
  });

  it("checks the signal before the first attempt: an ended start sends no pair message", async () => {
    const ended = new AbortController();
    ended.abort("engine");
    const pair = vi.fn();
    await expect(pairWith(pair, granting(), ended.signal)).rejects.toBe("engine");
    expect(pair).not.toHaveBeenCalled();
  });
});
