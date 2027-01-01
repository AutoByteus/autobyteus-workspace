import path from "node:path";
import type { AvailableCollaboratorEntry } from "../agent-collaboration/collaborators/available-collaborator-entry.js";
import { createServerLogger } from "../logging/server-app-logger.js";
import type { PeerNodeDiscovery } from "../remote-collaboration/discovery/peer-node-discovery.js";
import { RemoteCollaborationSettingsError } from "../remote-collaboration/domain/remote-collaboration-settings-error.js";
import type { PeerPairing } from "../remote-collaboration/pairing/peer-pairing.js";
import type { ComputerDocker } from "./computer-docker.js";
import { DATA_IN_COMPUTER } from "./computer-folders.js";

import { NODE_LOCAL_CONTROL_SOCKET } from "@autobyteus/application-sdk-contracts";

/** The computer's node's local control socket (in its data folder), which hands out its setup code. */
const LOCAL_CONTROL_SOCKET = `${DATA_IN_COMPUTER}/${NODE_LOCAL_CONTROL_SOCKET}`;
/** How long one health request may wait for an answer, and the pause between requests. */
const HEALTH_REQUEST_TIMEOUT_MS = 5_000;
const HEALTH_RETRY_PAUSE_MS = 250;
/** A pair the computer's node refused because it reached none of this node's addresses is asked again, after a pause. */
const PAIR_ATTEMPTS_MAX = 3;
const PAIR_RETRY_PAUSE_MS = 2_000;
/** Asks the socket for an access code's parts and prints its setup code and expiry (run with `node -e` inside the computer). */
const SETUP_CODE_SCRIPT = 'const s=require("net").createConnection(process.argv[1],()=>s.write("access-code\\n"));'
  + 's.setTimeout(5000,()=>process.exit(1));let d="";s.setEncoding("utf8");s.on("data",(c)=>{d+=c});'
  + 's.on("end",()=>{let r={};try{r=JSON.parse(d)}catch{}if(!r.setupCode||!r.expiresAt)process.exit(1);'
  + 'process.stdout.write(JSON.stringify({setupCode:r.setupCode,expiresAt:r.expiresAt}))});'
  + 's.on("error",()=>process.exit(1))';
/** Where package copies go inside the computer before they are imported. */
const PACKAGES_IN_COMPUTER = "/home/autobyteus/agent-packages";

/** A started computer's node as this node drives it during creation: its address and its owner credential (memory only). */
export type ComputerNodeSession = Readonly<{
  baseUrl: string;
  graphql<T>(query: string, variables?: Record<string, unknown>): Promise<T>;
}>;

/** A one-time setup code of a computer's node (30 minutes, one use), read over `docker exec`: never stored or logged. */
export type ComputerSetupCode = Readonly<{ setupCode: string; expiresAt: string }>;

export class ComputerPairingError extends Error {
  constructor(readonly code: "COMPUTER_START_FAILED" | "COMPUTER_PACKAGE_INVALID", message: string) {
    super(message);
    this.name = "ComputerPairingError";
  }
}

const logger = createServerLogger("computers");

/** Waits `ms`; an abort of `signal` ends the wait at once with its reason. */
const sleep = (ms: number, signal?: AbortSignal) => new Promise<void>((resolve, reject) => {
  signal?.throwIfAborted();
  const abort = () => { clearTimeout(timer); reject(signal!.reason); };
  const timer = setTimeout(() => { signal?.removeEventListener("abort", abort); resolve(); }, ms);
  signal?.addEventListener("abort", abort, { once: true });
});

/**
 * A new computer's node's setup as this node performs it (autobyteus-581 DS-003, autobyteus-661 AR-001; 739 keeps it
 * unchanged): its owner credential from a setup code read over `docker exec` (kept in memory for the creation only,
 * never stored), pairing with this node (this node has the computer's node make a grant, then pairs with it under
 * node keys, saving it marked `computer`), and the requested agent packages copied in and imported. Never puts a
 * credential or key into the computer.
 */
export class ComputerPairing {
  constructor(private readonly deps: Readonly<{
    docker: Pick<ComputerDocker, "exec" | "copyInto" | "makeDirectory">;
    pairing: Pick<PeerPairing, "pair">;
    discovery: Pick<PeerNodeDiscovery, "listAvailableAgents">;
    /** This node's ID: the grant the computer's node makes is for this node only (CR-001). */
    hostNodeId(): Promise<string>;
    fetch?: typeof fetch;
  }>) {}

  /**
   * Waits until the computer's node hands out a setup code (autobyteus-808 DS-012: also the code of an access code the
   * app adds the node by). `signal` ends the wait at once with its reason.
   */
  async readSetupCode(computerId: string, deadlineAt: number, signal?: AbortSignal): Promise<ComputerSetupCode> {
    for (;;) {
      signal?.throwIfAborted();
      if (Date.now() > deadlineAt) throw new ComputerPairingError("COMPUTER_START_FAILED", "The computer's AutoByteus node did not start in time.");
      const result = await this.deps.docker.exec(computerId, ["node", "-e", SETUP_CODE_SCRIPT, LOCAL_CONTROL_SOCKET], { timeoutMs: 10_000 });
      const answer = result.exitCode === 0 ? (() => { try { return JSON.parse(result.stdout) as Partial<ComputerSetupCode>; } catch { return null; } })() : null;
      if (typeof answer?.setupCode === "string" && answer.setupCode && typeof answer.expiresAt === "string") {
        return Object.freeze({ setupCode: answer.setupCode, expiresAt: answer.expiresAt });
      }
      await sleep(1_000);
    }
  }

  /**
   * Waits until the computer's node hands out a setup code and its published port answers (the node hands out codes a
   * moment before its HTTP server takes connections, API-E01), then exchanges the code once for an owner credential.
   */
  async connect(computerId: string, baseUrl: string, deadlineAt: number, signal?: AbortSignal): Promise<ComputerNodeSession> {
    const { setupCode } = await this.readSetupCode(computerId, deadlineAt, signal);
    const fetchImpl = this.deps.fetch ?? fetch;
    await this.untilAnswering(fetchImpl, baseUrl, deadlineAt, signal);
    const exchange = await fetchImpl(`${baseUrl}/rest/node-access/setup-exchanges`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ setupCode, desktopName: "computer host" }),
    });
    const issued = await exchange.json().catch(() => null) as { credential?: unknown } | null;
    if (exchange.status !== 201 || typeof issued?.credential !== "string") {
      throw new ComputerPairingError("COMPUTER_START_FAILED", `The computer's node refused its setup exchange (HTTP ${exchange.status}).`);
    }
    const credential = issued.credential;
    return Object.freeze({
      baseUrl,
      graphql: async <T>(query: string, variables: Record<string, unknown> = {}): Promise<T> => {
        const response = await fetchImpl(`${baseUrl}/graphql`, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${credential}` },
          body: JSON.stringify({ query, variables }),
        });
        const body = await response.json().catch(() => ({})) as { data?: T; errors?: Array<{ message?: string }> };
        if (body.errors?.length) throw new Error(body.errors.map((error) => error.message ?? "error").join("; "));
        if (!response.ok || !body.data) throw new Error(`HTTP ${response.status}`);
        return body.data;
      },
    });
  }

  /** Waits until a computer's node answers at its published port (a kept computer rebuilt on new ports, DS-008). */
  async waitUntilAnswering(baseUrl: string, deadlineAt: number, signal?: AbortSignal): Promise<void> {
    await this.untilAnswering(this.deps.fetch ?? fetch, baseUrl, deadlineAt, signal);
  }

  /** Asks `GET /rest/health` until any HTTP answer comes; a refused or dropped connection is asked again. */
  private async untilAnswering(fetchImpl: typeof fetch, baseUrl: string, deadlineAt: number, signal?: AbortSignal): Promise<void> {
    for (;;) {
      signal?.throwIfAborted();
      try {
        await fetchImpl(`${baseUrl}/rest/health`, { signal: AbortSignal.timeout(HEALTH_REQUEST_TIMEOUT_MS) });
        return;
      } catch {
        if (Date.now() > deadlineAt) {
          throw new ComputerPairingError("COMPUTER_START_FAILED", "The computer's node handed out its setup code, but its port did not answer in time.");
        }
        await sleep(HEALTH_RETRY_PAUSE_MS);
      }
    }
  }

  /**
   * Pairs the computer's node with this node (AR-001 steps 2–5): the computer's node makes a grant for an `own` node it
   * names `host`; this node pairs with it at once with the grant (the computer's node keeps the first of this node's
   * addresses that answers from inside its container, `host.docker.internal` for a node on loopback) and saves it as
   * `peerName` (a temporary computer's ID, a kept computer's name), marked `computer`. Returns the computer's node ID.
   * A new node may miss this node once (autobyteus-27): when it reaches none of this node's addresses, it has not used
   * the grant and is asked again with it, up to 3 attempts. `signal` is checked before each attempt and ends a pause at
   * once with its reason; an attempt already sent is not cut short.
   */
  async pair(session: ComputerNodeSession, peerName: string, signal?: AbortSignal): Promise<string> {
    const failed = (error: unknown) => new ComputerPairingError("COMPUTER_START_FAILED",
      `The computer's node could not pair with this node: ${error instanceof Error ? error.message : String(error)}`);
    let grant: string;
    try {
      grant = (await session.graphql<{ createPairingGrant: { grant: string } }>(
        'mutation($host: String!) { createPairingGrant(relation: "own", forNodeId: $host, nameForAsker: "host") { grant } }',
        { host: await this.deps.hostNodeId() },
      )).createPairingGrant.grant;
    } catch (error) {
      throw failed(error);
    }
    for (let attempt = 1; ; attempt += 1) {
      signal?.throwIfAborted();
      try {
        const outcome = await this.deps.pairing.pair({ address: session.baseUrl, grant, name: peerName, computer: true });
        if (outcome.state !== "paired" || !outcome.peer.computer) throw new Error("this node did not save it as its computer's peer");
        return outcome.peer.nodeId;
      } catch (error) {
        logger.warn(`Computer ${peerName} pairing attempt ${attempt}/${PAIR_ATTEMPTS_MAX} refused: ${error instanceof Error ? error.message : String(error)}`);
        const missed = error instanceof RemoteCollaborationSettingsError && error.details.refusedCode === "PAIR_ADDRESS_UNREACHABLE";
        if (!missed || attempt === PAIR_ATTEMPTS_MAX) throw failed(error);
      }
      await sleep(PAIR_RETRY_PAUSE_MS, signal);
    }
  }

  /**
   * Copies each package folder into the computer (a copy: the original stays out of its reach) and imports it there.
   * Returns the agents and teams the imports added, as this node addresses them over the peer channel.
   */
  async importPackages(session: ComputerNodeSession, computerId: string, packageFolders: readonly string[]): Promise<Readonly<{
    agents: readonly AvailableCollaboratorEntry[];
    teams: readonly AvailableCollaboratorEntry[];
  }>> {
    const before = new Set((await this.offer(computerId)).map((entry) => `${entry.kind}:${entry.address}`));
    for (const [index, folder] of packageFolders.entries()) {
      const target = `${PACKAGES_IN_COMPUTER}/${index + 1}-${path.basename(folder).replace(/[^A-Za-z0-9._-]+/g, "-")}`;
      await this.deps.docker.makeDirectory(computerId, target);
      await this.deps.docker.copyInto(computerId, folder, target);
      try {
        await session.graphql(
          "mutation($input: ImportAgentPackageInput!) { importAgentPackage(input: $input) { packageId } }",
          { input: { sourceKind: "LOCAL_PATH", source: target } },
        );
      } catch (error) {
        throw new ComputerPairingError("COMPUTER_PACKAGE_INVALID",
          `The agent package ${folder} could not be imported in the computer: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    const added = (await this.offer(computerId)).filter((entry) => !before.has(`${entry.kind}:${entry.address}`));
    return Object.freeze({
      agents: added.filter((entry) => entry.kind === "agent"),
      teams: added.filter((entry) => entry.kind === "agent_team"),
    });
  }

  private async offer(computerId: string): Promise<readonly AvailableCollaboratorEntry[]> {
    const answer = await this.deps.discovery.listAvailableAgents(computerId);
    if (!Array.isArray(answer)) {
      const refusal = answer as { code?: string; message?: string };
      throw new ComputerPairingError("COMPUTER_START_FAILED", `The computer's agents could not be listed: ${refusal.message ?? refusal.code ?? "refused"}`);
    }
    return answer;
  }
}
