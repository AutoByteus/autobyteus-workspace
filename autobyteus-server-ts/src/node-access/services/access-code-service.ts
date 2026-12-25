import { accessCodeAddressOf, formatAccessCode } from "../domain/access-code.js";
import type { CreatedSetupCode } from "./setup-code-service.js";

export class NoReachableAddressError extends Error {
  readonly code = "NODE_NO_REACHABLE_ADDRESS";
  readonly statusCode = 409;

  constructor() {
    super("This node has no address another computer can reach: join the private network, or allow this local network.");
    this.name = "NoReachableAddressError";
  }
}

/** Where another computer reaches this node: the default address and the others (`host:port` or URLs). */
export type ReachableAddresses = Readonly<{ address: string; otherAddresses: readonly string[] }>;

type CreatedAccessCode = Readonly<{ accessCode: string; expiresAt: string; address: string }>;

/**
 * Access codes (pairing-contract §6, REQ-021): a fresh setup code (NA-5) with this node's ID and the addresses another
 * computer reaches it at. Made by the owner in the app (Create access code) or on the node's own computer (the CLI and
 * the Docker launcher, through the local control socket). The setup code inside follows NA-5/NA-10 unchanged.
 */
export class AccessCodeService {
  constructor(private readonly deps: Readonly<{
    setupCodes: Readonly<{ create(): CreatedSetupCode }>;
    ownNodeId(): Promise<string>;
    /** Where another computer reaches this node, or `null` when nothing can (the node access composition decides). */
    reachableAddresses(): Promise<ReachableAddresses | null>;
  }>) {}

  /** The default address a code would carry now; `null` hides Create access code. */
  async address(): Promise<string | null> {
    return (await this.current())?.address ?? null;
  }

  async create(): Promise<CreatedAccessCode> {
    const reachable = await this.current();
    if (!reachable) throw new NoReachableAddressError();
    const nodeId = await this.deps.ownNodeId();
    const { setupCode, expiresAt } = this.deps.setupCodes.create();
    return Object.freeze({ accessCode: formatAccessCode({ nodeId, ...reachable, setupCode, expiresAt }), expiresAt, address: reachable.address });
  }

  /** What the local control socket answers `access-code` with: the code's parts, the addresses possibly none. */
  async parts(): Promise<Readonly<{ nodeId: string; address: string | null; otherAddresses: readonly string[] } & CreatedSetupCode>> {
    const [nodeId, reachable] = await Promise.all([this.deps.ownNodeId(), this.current()]);
    return Object.freeze({ nodeId, address: reachable?.address ?? null, otherAddresses: reachable?.otherAddresses ?? [], ...this.deps.setupCodes.create() });
  }

  private async current(): Promise<ReachableAddresses | null> {
    const reachable = await this.deps.reachableAddresses().catch(() => null);
    return reachable && Object.freeze({ address: accessCodeAddressOf(reachable.address), otherAddresses: Object.freeze(reachable.otherAddresses.map(accessCodeAddressOf)) });
  }
}
