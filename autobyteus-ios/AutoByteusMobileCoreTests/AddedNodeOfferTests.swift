import XCTest
@testable import AutoByteusMobileCore

/// Calls that answer when the test says, oldest first.
@MainActor
final class Held<Value: Sendable> {
    private var waiting: [CheckedContinuation<Value, Never>] = []
    var count: Int { waiting.count }
    func wait() async -> Value { await withCheckedContinuation { waiting.append($0) } }
    func answer(_ value: Value) { waiting.removeFirst().resume(returning: value) }
}

@MainActor
final class AddedNodeOfferTests: XCTestCase {
    private final class Source: AddedNodeSource, @unchecked Sendable {
        var vpn = true
        let names: Held<String?>
        let links: Held<String?>
        init(names: Held<String?>, links: Held<String?>) { (self.names, self.links) = (names, links) }
        func onVPN() -> Bool { vpn }
        func name() async -> String? { await names.wait() }
        func pairingLink() async -> String? { await links.wait() }
    }

    private let names = Held<String?>()
    private let links = Held<String?>()
    /// The 3 seconds of each look.
    private let limits = Held<Void>()
    private lazy var source = Source(names: names, links: links)
    private lazy var offer = AddedNodeOffer(source: source, limit: { [limits] in await limits.wait() })
    private var states: [AddedNodeState] = []

    /// Starts a look and waits until its question and its 3 seconds are under way.
    private func look() async throws {
        let asked = names.count, timed = limits.count
        offer.look { self.states.append($0) }
        if source.vpn { try await until { self.names.count == asked + 1 && self.limits.count == timed + 1 } }
    }

    private func until(_ condition: () -> Bool) async throws {
        let deadline = Date().addingTimeInterval(TestLimits.mustHappenSeconds)
        while !condition() && Date() < deadline { try await Task.sleep(nanoseconds: 1_000_000) }
        XCTAssertTrue(condition())
    }

    /// Long enough for an answer that must change nothing to have been dropped.
    private func pause() async throws { try await Task.sleep(nanoseconds: 50_000_000) }

    func testWithoutTheVPNNothingIsAskedAndNothingWaits() async throws {
        source.vpn = false

        try await look()
        try await pause()

        XCTAssertEqual(states, [.notOnVPN], "told apart from a computer that offers nothing")
        XCTAssertEqual(names.count + limits.count, 0)
    }

    func testOnTheVPNItLooksAndOffersTheComputer() async throws {
        try await look()
        names.answer("Home Mac")
        try await until { self.states.count == 2 }

        XCTAssertEqual(states, [.looking, .found("Home Mac")])
    }

    func testAComputerThatDidNotAddThisPhoneEndsTheLook() async throws {
        try await look()
        names.answer(nil)
        try await until { self.states.count == 2 }

        XCTAssertEqual(states, [.looking, .nothing])
    }

    func testALaterAnswerThanThreeSecondsCountsAsNotFound() async throws {
        try await look()
        limits.answer(())
        try await until { self.states.count == 2 }
        names.answer("Home Mac")
        try await pause()

        XCTAssertEqual(states, [.looking, .nothing])
    }

    func testAnAnswerInTimeIsNotUndoneByTheTimer() async throws {
        try await look()
        names.answer("Home Mac")
        try await until { self.states.count == 2 }
        limits.answer(())
        try await pause()

        XCTAssertEqual(states, [.looking, .found("Home Mac")])
    }

    func testLookingAgainKeepsAnOfferedComputerUntilTheNewAnswer() async throws {
        try await look()
        names.answer("Home Mac")
        try await until { self.states.count == 2 }
        states = []

        try await look()
        names.answer(nil)
        try await until { self.states.count == 2 }

        XCTAssertEqual(states, [.found("Home Mac"), .nothing])
    }

    func testTheTapAsksForTheLinkAndCancelDropsIt() async throws {
        var received: [String?] = []
        offer.connect { received.append($0) }
        try await until { self.links.count == 1 }
        links.answer("http://10.94.0.1:8000/mobile?pairing=abc")
        try await until { received.count == 1 }

        offer.connect { received.append($0) }
        try await until { self.links.count == 1 }
        offer.cancel()
        links.answer("http://10.94.0.1:8000/mobile?pairing=late")
        try await pause()

        offer.connect { received.append($0) }
        try await until { self.links.count == 1 }
        links.answer(nil)
        try await until { received.count == 2 }

        XCTAssertEqual(received, ["http://10.94.0.1:8000/mobile?pairing=abc", nil])
    }
}
