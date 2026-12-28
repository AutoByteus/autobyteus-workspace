import Foundation

/// What the phone shows on its way onto the VPN (autobyteus-951, DS-4 and DS-5).
public enum VpnStep: Equatable {
    /// A WireGuard code was scanned here and the phone is not on the VPN.
    case useWireGuard
    case looking
    /// The computer that has just added this phone, offered by name.
    case offer(String)
    /// On the VPN, nothing offered: AutoByteus's own code is still to be scanned.
    case oneMoreCode
    case cantReach(CantReachReason)
}

/// Decides what to say after a WireGuard code, or when nothing answered: the computer that has just added this phone
/// offers itself, or else what helps. The look for that computer is `AddedNodeOffer`'s, one at a time. Android's
/// `VpnGuide`.
@MainActor
public final class VpnGuide {
    private let offer: AddedNodeOffer
    private var showing = false

    public init(offer: AddedNodeOffer) {
        self.offer = offer
    }

    public func afterWireGuardCode(_ show: @escaping (VpnStep) -> Void) {
        look(notOnVPN: .useWireGuard, noOffer: .oneMoreCode, show: show)
    }

    public func cantReach(_ attempt: UnansweredAttempt, _ show: @escaping (VpnStep) -> Void) {
        let way = ConnectionWay.of(attempt.host)
        look(
            notOnVPN: .cantReach(.unanswered(way, onVPN: false)),
            noOffer: .cantReach(.unanswered(way, onVPN: true)),
            show: show
        )
    }

    /// A change of screen ends a running look, unless the look itself shows that screen.
    public func screenChanged() {
        if !showing { offer.cancel() }
    }

    private func look(notOnVPN: VpnStep, noOffer: VpnStep, show: @escaping (VpnStep) -> Void) {
        offer.look { [weak self] state in
            guard let self else { return }
            let step: VpnStep
            switch state {
            case .notOnVPN: step = notOnVPN
            case .looking: step = .looking
            case .found(let name): step = .offer(name)
            case .nothing: step = noOffer
            }
            self.showing = true
            defer { self.showing = false }
            show(step)
        }
    }
}
