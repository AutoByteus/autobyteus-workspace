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

export type CreatedAccessCode = Readonly<{ accessCode: string; expiresAt: string; address: string }>;

/**
 * Access codes (pairing-contract §6, REQ-021): a fresh setup code (NA-5) with this node's ID and an address another
 * computer reaches. Made by the owner in the app (Create access code) or on the node's own computer (the CLI and the
 * Docker launcher, through the local control socket). The setup code inside follows NA-5/NA-10 unchanged.
 */
export class AccessCodeService {
  constructor(private readonly deps: Readonly<{
    setupCodes: Readonly<{ create(): CreatedSetupCode }>;
    ownNodeId(): Promise<string>;
    /** Where another computer reaches this node (`host:port` or a URL), or `null` when nothing can (see `reachableAddress`). */
    reachableAddress(): Promise<string | null>;
  }>) {}

  /** The address a code would carry now; `null` hides Create access code. */
  async address(): Promise<string | null> {
    const address = await this.deps.reachableAddress().catch(() => null);
    return address ? accessCodeAddressOf(address) : null;
  }

  /** A new access code; `address` overrides this node's own (the launcher knows where it published the node). */
  async create(address?: string | null): Promise<CreatedAccessCode> {
    const target = address?.trim() ? accessCodeAddressOf(address) : await this.address();
    if (!target) throw new NoReachableAddressError();
    const nodeId = await this.deps.ownNodeId();
    const { setupCode, expiresAt } = this.deps.setupCodes.create();
    return Object.freeze({ accessCode: formatAccessCode({ nodeId, address: target, setupCode, expiresAt }), expiresAt, address: target });
  }

  /** What the local control socket answers `access-code` with: the code's parts, the address possibly none. */
  async parts(): Promise<Readonly<{ nodeId: string; address: string | null } & CreatedSetupCode>> {
    const [nodeId, address] = await Promise.all([this.deps.ownNodeId(), this.address()]);
    return Object.freeze({ nodeId, address, ...this.deps.setupCodes.create() });
  }
}
