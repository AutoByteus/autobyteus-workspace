import XCTest
import AutoByteusMobileCore

/// Shared or kept text (autobyteus-279 REQ-002, REQ-007): the demo link opens the demo, a pairing link connects, other
/// text becomes an address to check, nothing usable does nothing; each with the share sheet's exact message. A WireGuard
/// configuration is neither kept nor repeated (autobyteus-951 D-9).
final class SharedTextActionTests: XCTestCase {
    private let pairingJSON = #"{"version":1,"serverBaseUrl":"https://desk.tailnet.ts.net","pairingCode":"abc","expiresAt":"2026-05-21T00:00:00.000Z","serverName":"Desk"}"#

    func testTheDemoLink() {
        XCTAssertEqual(.openDemo, SharedTextAction.classify(" autobyteus://demo \n"))
        XCTAssertEqual(.openDemo, SharedTextAction.classify("AUTOBYTEUS://DEMO/"))
        XCTAssertTrue(DemoLink.matches("autobyteus://demo"))
        XCTAssertFalse(DemoLink.matches("autobyteus://demo-node"))
        XCTAssertEqual("Saved. Open AutoByteus to see the demo.", SharedTextAction.openDemo.shareMessage)
    }

    func testAPairingLink() {
        XCTAssertEqual(.connect(pairingLink: pairingJSON), SharedTextAction.classify(pairingJSON))
        XCTAssertEqual("Saved. Open AutoByteus to connect.", SharedTextAction.classify(pairingJSON).shareMessage)
    }

    func testOtherText() {
        XCTAssertEqual(.typeAddress(prefill: "my-computer.local"), SharedTextAction.classify("  my-computer.local "))
        XCTAssertEqual("Saved. Open AutoByteus to use it as an address.", SharedTextAction.typeAddress(prefill: "x").shareMessage)
    }

    /// The configuration holds a placeholder where the key stands.
    func testAWireGuardConfigurationIsCarriedWithoutItsTextAndNotKept() {
        let configuration = "[Interface]\nPrivateKey = placeholder\nAddress = 10.94.0.3/32\n\n[Peer]\nEndpoint = 203.0.113.7:51820\n"
        let action = SharedTextAction.classify(configuration)
        XCTAssertEqual(.wireGuardCode, action)
        XCTAssertFalse(action.keepsText)
        XCTAssertEqual("This code is for the WireGuard app. Scan it there and turn on its switch.", action.shareMessage)
        for part in ["PrivateKey", "placeholder", "203.0.113.7"] { XCTAssertFalse(action.shareMessage.contains(part)) }
    }

    func testOnlyAUsableTextIsKept() {
        XCTAssertTrue(SharedTextAction.classify(pairingJSON).keepsText)
        XCTAssertTrue(SharedTextAction.openDemo.keepsText)
        XCTAssertTrue(SharedTextAction.classify("my-computer.local").keepsText)
        XCTAssertFalse(SharedTextAction.nothing.keepsText)
    }

    func testNothingUsable() {
        XCTAssertEqual(.nothing, SharedTextAction.classify(" \n "))
        XCTAssertEqual("AutoByteus couldn’t read text or a link from this share.", SharedTextAction.nothing.shareMessage)
    }
}
