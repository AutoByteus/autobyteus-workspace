import Foundation

/// What the node list shows about the computer that has just added this phone to its VPN.
public enum AddedNodeState: Equatable {
    case nothing
    /// The phone has no address in the VPN's network, so nothing was asked. The node list shows nothing for it.
    case notOnVPN
    case looking
    case found(String)
}

/// The node list's look for the computer that has just added this phone (autobyteus-945). It looks each time the list
/// shows and each time the app comes back to it, for 3 seconds at most: a later answer counts as not found. It only
/// offers; the phone connects when the user taps, because anyone's computer could answer at that address. Android's
/// `AddedNodeOffer`.
@MainActor
public final class AddedNodeOffer {
    private let source: AddedNodeSource
    private let limit: @Sendable () async -> Void
    private var generation = 0
    private var answeredGeneration = 0
    private var shown: AddedNodeState = .nothing

    public init(
        source: AddedNodeSource,
        limit: @escaping @Sendable () async -> Void = { try? await Task.sleep(nanoseconds: 3_000_000_000) }
    ) {
        self.source = source
        self.limit = limit
    }

    public func look(_ onState: @escaping (AddedNodeState) -> Void) {
        generation += 1
        let current = generation
        guard source.onVPN() else { return show(.notOnVPN, onState) }
        // A computer already offered stays while it is asked again, so the screen doesn't blink.
        if case .found = shown { show(shown, onState) } else { show(.looking, onState) }
        Task { [weak self, source] in
            let name = await source.name()
            self?.answer(current, name, onState)
        }
        Task { [weak self, limit] in
            await limit()
            self?.answer(current, nil, onState)
        }
    }

    /// The tap: asks for a pairing link. `onLink` gets `nil` when the computer no longer offers one.
    public func connect(_ onLink: @escaping (String?) -> Void) {
        generation += 1
        let current = generation
        shown = .nothing
        Task { [weak self, source] in
            let link = await source.pairingLink()
            guard let self, current == self.generation else { return }
            onLink(link)
        }
    }

    /// The connecting screen was left: late answers are dropped.
    public func cancel() {
        generation += 1
    }

    /// The first of the answer and the 3 seconds decides a look; a newer look or a cancel makes both too late.
    private func answer(_ look: Int, _ name: String?, _ onState: (AddedNodeState) -> Void) {
        guard look == generation, look != answeredGeneration else { return }
        answeredGeneration = look
        show(name.map(AddedNodeState.found) ?? .nothing, onState)
    }

    private func show(_ state: AddedNodeState, _ onState: (AddedNodeState) -> Void) {
        shown = state
        onState(state)
    }
}
