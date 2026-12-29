import XCTest
import AutoByteusMobileCore

/// The network a node's address takes, read from the address alone (autobyteus-951 D-10, as Android).
final class ConnectionWayTests: XCTestCase {
    private func assertWay(_ way: ConnectionWay, _ hosts: String..., file: StaticString = #filePath, line: UInt = #line) {
        for host in hosts { XCTAssertEqual(ConnectionWay.of(host), way, host, file: file, line: line) }
    }

    func testTheVPNIsItsOwnNetworkOnly() {
        assertWay(.vpn, "10.94.0.1", "10.94.0.200")
        assertWay(.other, "10.94.1.1", "10.0.0.5", "172.16.4.2", "172.31.0.1")
    }

    func testTailscalesAddressesAndNames() {
        assertWay(
            .tailscale, "100.64.0.1", "100.127.255.254", "test-desktop.example-tailnet.ts.net", "Test.Example-Tailnet.TS.NET.",
            "fd7a:115c:a1e0::1", "[fd7a:115c:a1e0:ab12:4843:cd96:6258:1]")
        assertWay(.other, "100.63.255.255", "100.128.0.1", "fd7a:115c:a1e1::1", "ts.net.example.com")
    }

    func testAHomeNetworksAddress() {
        assertWay(.homeNetwork, "192.168.1.25", "test-node.local")
    }

    func testEverythingElseIsAnotherAddress() {
        assertWay(.other, "203.0.113.10", "node.example.com", "2001:db8::1", "999.1.1.1", "192.168.1", "")
    }

    func testTheWordsAfterTheState() {
        XCTAssertEqual([ConnectionWay.vpn, .tailscale, .homeNetwork, .other].map(\.label), ["VPN", "Tailscale", "Wi-Fi", "Other address"])
    }
}
