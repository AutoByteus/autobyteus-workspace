import XCTest
import AutoByteusMobileCore

/// "Can't reach <node>" (autobyteus-279 REQ-001; autobyteus-951 UIS-006, as Android): the reason an answer gives, the one
/// read from the address and the VPN when nothing answered, and what each offers.
final class CantReachReasonTests: XCTestCase {
    func testTheReasonAnAnswerGives() {
        XCTAssertNil(CantReachReason.answeredReason(for: ConnectionDiagnosticMapper.fromError(URLError(.cannotConnectToHost))), "nothing answered")
        XCTAssertEqual(.phoneAccessOff, CantReachReason.answeredReason(for: ConnectionDiagnosticMapper.phoneAccessDisabled()))
        XCTAssertEqual(.addressNotUsable, CantReachReason.answeredReason(for: ConnectionDiagnosticMapper.invalidURL("x")))
        XCTAssertEqual(.noAnswer, CantReachReason.answeredReason(for: ConnectionDiagnosticMapper.fromHTTPStatus(503)))
        XCTAssertEqual(.noAnswer, CantReachReason.answeredReason(for: ConnectionDiagnosticMapper.webViewLoadFailed()))
    }

    func testWhenNothingAnsweredTheAddressAndTheVPNSayWhy() {
        let ways: [ConnectionWay] = [.tailscale, .vpn, .homeNetwork, .other]
        XCTAssertEqual(ways.map { CantReachReason.unanswered($0, onVPN: false) }, [.tailscaleOff, .vpnOff, .homeNetworkAddress, .otherAddress])
        XCTAssertEqual(ways.map { CantReachReason.unanswered($0, onVPN: true) }, [.tailscaleReplaced, .noAnswer, .homeNetworkAddress, .otherAddress])
    }

    func testWhatEachReasonOffers() {
        XCTAssertEqual(CantReachReason.allCases.filter(\.offersTailscale), [.tailscaleOff])
        XCTAssertEqual(CantReachReason.allCases.filter(\.scanFirst), [.tailscaleReplaced])
        XCTAssertEqual(CantReachReason.allCases.filter { !$0.canRetry }, [.addressNotUsable, .notAnAutoByteusCode])
    }

    func testTheApprovedTexts() {
        XCTAssertEqual("Turn on Tailscale on this phone.", CantReachReason.tailscaleOff.text(nodeName: "Desk"))
        XCTAssertEqual(
            "This connection uses Tailscale, and WireGuard is on instead. On your computer, open Nodes › Phone Setup and scan its code.",
            CantReachReason.tailscaleReplaced.text(nodeName: "Desk"))
        XCTAssertEqual("Turn on the switch in WireGuard.", CantReachReason.vpnOff.text(nodeName: "Desk"))
        XCTAssertEqual("Connect this phone to the same Wi-Fi as the computer.", CantReachReason.homeNetworkAddress.text(nodeName: "Desk"))
        XCTAssertEqual(
            "Desk didn’t answer. Check this phone’s network, and that the computer is on and awake.",
            CantReachReason.otherAddress.text(nodeName: "Desk"))
        XCTAssertEqual("Desk didn’t answer. Check that the computer is on and awake.", CantReachReason.noAnswer.text(nodeName: "Desk"))
        XCTAssertEqual("That isn’t an AutoByteus QR code.", CantReachReason.notAnAutoByteusCode.text(nodeName: ""))
        for reason in CantReachReason.allCases {
            XCTAssertFalse(reason.text(nodeName: "Desk").contains("://"), "\(reason) names no address")
        }
    }

    /// An open page that does not load names no app: its address may take any network (D-10).
    func testAPageThatDoesNotLoadNamesNoAppAndNoError() {
        let diagnostic = ConnectionDiagnosticMapper.webViewLoadFailed()
        XCTAssertEqual("Check this phone’s network, and that the computer is on and awake.", diagnostic.message)
        XCTAssertEqual("Then tap Retry.", diagnostic.recoveryAction)
    }
}
