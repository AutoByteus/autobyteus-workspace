/**
 * This computer's network facts that network admission needs (NA-3, design M-6). `NodeNetworkService`
 * (`remote-access`) reads them from the computer; `NetworkAdmission` keeps a snapshot.
 */
export type NetworkAdmissionFacts = Readonly<{
  /** In a container the client address cannot tell this computer from the local network: every arrival is admitted. */
  runsInContainer: boolean;
  /** This computer's Tailscale addresses (IPv4 and IPv6). */
  tailscaleAddresses: readonly string[];
  /** The local network this computer is on: its subnets (`address/prefix`) and whether the owner allowed it. */
  localNetwork: Readonly<{ subnets: readonly string[]; allowed: boolean }> | null;
  /**
   * autobyteus-736 C-3: the VPN of the routed network provider in use (connected), with the private ranges it may accept
   * (`acceptedRanges`, never public, never `0.0.0.0/0`); during a provider switch also the old routed provider's (held).
   * `null` when no routed provider is in use.
   */
  vpnNetwork: Readonly<{ acceptedRanges: readonly string[] }> | null;
}>;

export type NetworkAdmissionFactsSource = Readonly<{
  readAdmissionFacts(): Promise<NetworkAdmissionFacts>;
  /** Called when the owner allows or disallows a local network, or a routed provider's VPN changes, so the snapshot is read again at once. */
  onAdmissionFactsChanged(listener: () => void): () => void;
}>;

/** The two addresses of one connection, as Node reports them (`socket.remoteAddress`, `socket.localAddress`). */
export type ConnectionAddresses = Readonly<{
  clientAddress: string | undefined;
  localAddress: string | undefined;
  /**
   * The connection came over the private network: the network program handed it to the node with its caller
   * (autobyteus-661 REQ-003). Such a connection is admitted by that fact, never as one from this computer.
   */
  privateNetwork?: boolean;
}>;

/** Whether a connection arrived from a network this node accepts (NA-3); `NetworkAdmission` implements it. */
export type NetworkAdmissionCheck = Readonly<{ admits(connection: ConnectionAddresses): Promise<boolean> }>;
