import Foundation

/// Why "Can't reach <node>" shows, as Android's `CantReachReason` (autobyteus-279 REQ-001; autobyteus-951 UIS-006): what
/// helps and the plain body text. No text carries an address, a URL or an error's own text.
public enum CantReachReason: String, Equatable, CaseIterable {
    /// A Tailscale address, and the phone is not on the VPN.
    case tailscaleOff
    /// A Tailscale address while the phone is on the VPN, which turns Tailscale off.
    case tailscaleReplaced
    /// An address in the VPN, and the phone is not on it.
    case vpnOff
    case homeNetworkAddress
    case otherAddress
    /// The computer did not answer although the way to it stands, or it answered with an error.
    case noAnswer
    case phoneAccessOff
    /// A typed address that could not be read.
    case addressNotUsable
    case notAnAutoByteusCode

    public var canRetry: Bool {
        switch self {
        case .tailscaleOff, .tailscaleReplaced, .vpnOff, .homeNetworkAddress, .otherAddress, .noAnswer, .phoneAccessOff:
            return true
        case .addressNotUsable, .notAnAutoByteusCode: return false
        }
    }

    /// Tailscale is the only app a reason can open: no app can open WireGuard on an iPhone.
    public var offersTailscale: Bool { self == .tailscaleOff }

    /// Only the computer's code helps, so scanning stands before Retry.
    public var scanFirst: Bool { self == .tailscaleReplaced }

    /// The body under "Can't reach <node>".
    public func text(nodeName: String) -> String {
        switch self {
        case .tailscaleOff: return "Turn on Tailscale on this phone."
        case .tailscaleReplaced:
            return "This connection uses Tailscale, and WireGuard is on instead. On your computer, open Nodes › Phone Setup and scan its code."
        case .vpnOff: return "Turn on the switch in WireGuard."
        case .homeNetworkAddress: return "Connect this phone to the same Wi-Fi as the computer."
        case .otherAddress: return "\(nodeName) didn’t answer. Check this phone’s network, and that the computer is on and awake."
        case .noAnswer: return "\(nodeName) didn’t answer. Check that the computer is on and awake."
        case .phoneAccessOff: return "\(nodeName) is reachable, but Phone access is off."
        case .addressNotUsable: return "Check the address and try again."
        case .notAnAutoByteusCode: return "That isn’t an AutoByteus QR code."
        }
    }

    /// Why nothing answered: from the kind of address and whether the phone is on the VPN (DS-005).
    public static func unanswered(_ way: ConnectionWay, onVPN: Bool) -> CantReachReason {
        switch way {
        case .tailscale: return onVPN ? .tailscaleReplaced : .tailscaleOff
        case .vpn: return onVPN ? .noAnswer : .vpnOff
        case .homeNetwork: return .homeNetworkAddress
        case .other: return .otherAddress
        }
    }

    /// The reason an answer gives, or `nil` when nothing answered.
    public static func answeredReason(for diagnostic: ConnectionDiagnostic) -> CantReachReason? {
        switch diagnostic.kind {
        case .networkUnreachable: return nil
        case .phoneAccessDisabled: return .phoneAccessOff
        case .invalidURL, .httpNeedsAcknowledgement: return .addressNotUsable
        default: return .noAnswer
        }
    }
}
