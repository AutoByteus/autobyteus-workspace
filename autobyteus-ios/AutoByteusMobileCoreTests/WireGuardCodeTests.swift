import XCTest
import AutoByteusMobileCore

/// Telling a WireGuard configuration from other texts (autobyteus-951 D-9). The configurations hold a placeholder where
/// the key stands; nothing real.
final class WireGuardCodeTests: XCTestCase {
    func testAConfigurationWithAPrivateKeyIsAWireGuardCode() {
        XCTAssertTrue(WireGuardCode.matches("[Interface]\nPrivateKey = placeholder\nAddress = 10.94.0.3/32\n\n[Peer]\n"))
        XCTAssertTrue(WireGuardCode.matches("# home\r\n  [interface]\r\nListenPort = 51820\r\nprivatekey=placeholder\r\n"))
    }

    func testOtherTextsAreNot() {
        let others = [
            "",
            "http://203.0.113.10:8000/mobile?pairing=abc",
            "[Interface]",
            "PrivateKey = placeholder",
            "[Peer]\nPrivateKey = placeholder",
            "The [Interface] section holds the PrivateKey = line.",
        ]
        for text in others { XCTAssertFalse(WireGuardCode.matches(text), text) }
    }
}
