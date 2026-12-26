import XCTest
import AutoByteusMobileCore

/// What the phone says after a WireGuard code, or when nothing answered (autobyteus-951 DS-4, DS-5, as Android's
/// `VpnGuideTest`).
@MainActor
final class VpnGuideTests: XCTestCase {
    private final class Source: AddedNodeSource, @unchecked Sendable {
        var vpn = true
        let names: Held<String?>
        init(names: Held<String?>) { self.names = names }
        func onVPN() -> Bool { vpn }
        func name() async -> String? { await names.wait() }
        func pairingLink() async -> String? { nil }
    }

    private let names = Held<String?>()
    private lazy var source = Source(names: names)
    /// The 3 seconds never pass in these tests.
    private lazy var guide = VpnGuide(
        offer: AddedNodeOffer(source: source, limit: { try? await Task.sleep(nanoseconds: 60_000_000_000) }))
    private var steps: [VpnStep] = []

    /// As the coordinator does: showing a step leaves the screen that was there.
    private func show(_ step: VpnStep) {
        guide.screenChanged()
        steps.append(step)
    }

    /// The computer answers the look's question, and the step the answer leads to is waited for.
    private func answer(_ name: String?) async throws {
        try await until { self.names.count == 1 }
        let shown = steps.count
        names.answer(name)
        try await until { self.steps.count > shown }
    }

    private func until(_ condition: () -> Bool) async throws {
        let deadline = Date().addingTimeInterval(TestLimits.mustHappenSeconds)
        while !condition() && Date() < deadline { try await Task.sleep(nanoseconds: 1_000_000) }
        XCTAssertTrue(condition())
    }

    func testAWireGuardCodeOffTheVPNIsForTheWireGuardApp() {
        source.vpn = false

        guide.afterWireGuardCode { self.show($0) }

        XCTAssertEqual(steps, [.useWireGuard])
    }

    func testShowingThatItLooksDoesNotEndTheLook() async throws {
        guide.afterWireGuardCode { self.show($0) }
        try await answer("Home Mac")

        XCTAssertEqual(steps, [.looking, .offer("Home Mac")])
    }

    func testOnTheVPNWithoutAnOfferOneMoreCodeIsToBeScanned() async throws {
        guide.afterWireGuardCode { self.show($0) }
        try await answer(nil)

        XCTAssertEqual(steps, [.looking, .oneMoreCode])
    }

    func testAnotherScreenEndsTheLook() async throws {
        guide.afterWireGuardCode { self.show($0) }
        guide.screenChanged()
        try await until { self.names.count == 1 }
        names.answer("Home Mac")
        // Long enough for an answer that must change nothing to have been dropped.
        try await Task.sleep(nanoseconds: 50_000_000)

        XCTAssertEqual(steps, [.looking])
    }

    func testWhenNothingAnswersOffTheVPNTheAddressSaysWhy() {
        source.vpn = false

        for host in ["100.64.0.9", "10.94.0.1", "192.168.1.25", "203.0.113.10"] {
            guide.cantReach(UnansweredAttempt(nodeName: "Home Mac", host: host)) { self.show($0) }
        }

        XCTAssertEqual(steps, [.cantReach(.tailscaleOff), .cantReach(.vpnOff), .cantReach(.homeNetworkAddress), .cantReach(.otherAddress)])
    }

    func testWhenNothingAnswersOnTheVPNTheOfferStandsInsteadOfTheReason() async throws {
        guide.cantReach(UnansweredAttempt(nodeName: "Home Mac", host: "100.64.0.9")) { self.show($0) }
        try await answer("Home Mac")

        XCTAssertEqual(steps, [.looking, .offer("Home Mac")])
    }

    func testWhenNothingAnswersAndNothingIsOfferedTheReasonKnowsThatTheVPNIsOn() async throws {
        guide.cantReach(UnansweredAttempt(nodeName: "Home Mac", host: "100.64.0.9")) { self.show($0) }
        try await answer(nil)

        XCTAssertEqual(steps, [.looking, .cantReach(.tailscaleReplaced)])
    }
}
