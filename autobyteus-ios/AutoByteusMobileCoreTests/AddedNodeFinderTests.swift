import XCTest
@testable import AutoByteusMobileCore

final class AddedNodeFinderTests: XCTestCase {
    private var answer: (Int, [String: String], Data) = (404, [:], Data())
    private var node: TinyHTTPListener!

    override func setUpWithError() throws {
        node = try TinyHTTPListener { [weak self] _ in self?.answer ?? (404, [:], Data()) }
    }

    override func tearDown() {
        node?.stop()  // `nil` when the server did not start: the test has failed with that reason already.
    }

    private func finder(_ addresses: [String] = []) -> AddedNodeFinder {
        AddedNodeFinder(addresses: { addresses }, origin: node.origin, timeoutSeconds: TestLimits.mustHappenSeconds)
    }

    private func json(_ body: String) -> (Int, [String: String], Data) {
        (200, ["Content-Type": "application/json"], Data(body.utf8))
    }

    func testOnlyAnAddressInTheVPNsNetworkCountsAsOnTheVPN() {
        XCTAssertTrue(finder(["192.168.1.20", "10.94.0.5"]).onVPN())
        XCTAssertFalse(finder(["192.168.1.20", "10.94.1.5", "10.95.0.5", "100.64.0.5", "110.94.0.5"]).onVPN())
        XCTAssertFalse(finder().onVPN())
    }

    func testThePhonesInterfaceAddressesAreRead() {
        XCTAssertTrue(AddedNodeFinder.interfaceAddresses().contains("127.0.0.1"))
    }

    func testTheNameComesFromTheNodesAddedPhoneRoute() async {
        answer = json(#"{"name":" Home Mac "}"#)

        let name = await finder().name()

        XCTAssertEqual(name, "Home Mac")
        XCTAssertEqual(node.requests.map(\.method), ["GET"])
        XCTAssertEqual(node.requests.map(\.path), ["/rest/remote-access/added-phone"])
    }

    func testAnythingButANamedNodeIsNotFound() async {
        let none = await finder().name()
        XCTAssertNil(none, "404")
        answer = json("<html>")
        let notJSON = await finder().name()
        XCTAssertNil(notJSON, "not JSON")
        answer = json(#"{"name":"  "}"#)
        let blank = await finder().name()
        XCTAssertNil(blank, "no name")
        node.stop()
        let gone = await finder().name()
        XCTAssertNil(gone, "nothing there")
    }

    func testTheLinkIsAskedForWithAJSONPost() async {
        answer = json(#"{"mobileUrl":"http://10.94.0.1:8000/mobile?pairing=abc"}"#)

        let link = await finder().pairingLink()

        XCTAssertEqual(link, "http://10.94.0.1:8000/mobile?pairing=abc")
        XCTAssertEqual(node.requests.map(\.method), ["POST"])
        XCTAssertEqual(node.requests.first?.header("Content-Type"), "application/json")
    }

    func testANodeThatNoLongerOffersThePhoneGivesNoLink() async {
        let link = await finder().pairingLink()

        XCTAssertNil(link)
    }
}
