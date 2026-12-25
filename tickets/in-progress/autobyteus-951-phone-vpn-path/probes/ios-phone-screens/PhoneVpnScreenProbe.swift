import XCTest

/// autobyteus-951 probe, not a repository test: drives the iPhone app's phone-on-the-VPN screens and its share sheet in a
/// simulator. `run.sh` says how. It needs the stand-in (`stand-in.py`) on 127.0.0.1:29877 and the repository's fake node
/// named "Home Mac" on 127.0.0.1:29878. The WireGuard configuration is made up: a placeholder stands where the key does.
class PhoneVpnProbeBase: XCTestCase {
    let wait: TimeInterval = 40
    let standIn = "http://127.0.0.1:29877"
    let node = "http://127.0.0.1:29878"
    let config = "[Interface]\nPrivateKey = placeholder\nAddress = 10.94.0.3/32\n\n[Peer]\nEndpoint = 203.0.113.7:51820\n"

    override func setUp() { continueAfterFailure = false }

    func launch(_ environment: [String: String] = [:], reset: Bool = true) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchEnvironment = environment
        app.launchEnvironment["AUTOBYTEUS_CONNECTION_TIMEOUT_SECONDS"] = "6"
        if reset { app.launchEnvironment["AUTOBYTEUS_RESET_SAVED_NODES"] = "1" }
        app.launch()
        return app
    }

    func shot(_ app: XCUIApplication, _ name: String) {
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }

    func see(_ app: XCUIApplication, _ text: String, _ message: String = "", file: StaticString = #filePath, line: UInt = #line) {
        XCTAssertTrue(app.staticTexts[text].waitForExistence(timeout: wait), "\(text) \(message)", file: file, line: line)
    }

    func pairing(_ base: String) -> String {
        #"{"version":1,"serverBaseUrl":"\#(base)","pairingCode":"abc","expiresAt":"2027-01-01T00:00:00.000Z","serverName":"Home Mac"}"#
    }

    /// The simulator has no camera: the scanner gives way to a message; this waits for it.
    func scannerMessage(_ app: XCUIApplication) -> XCUIElement {
        let ok = app.alerts.buttons["OK"]
        XCTAssertTrue(ok.waitForExistence(timeout: wait), "the scanner's message")
        return ok
    }
}

final class PhoneVpnScreenProbe: PhoneVpnProbeBase {
    func test01WireGuardCodeOffTheVPN() {
        let app = launch(["AUTOBYTEUS_UI_TEST_SHARED_TEXT": config])
        see(app, "This code is for the WireGuard app")
        see(app, "Scan it there and turn on its switch. Then come back here.")
        XCTAssertTrue(app.buttons["cantReach.wireGuard"].exists)
        XCTAssertTrue(app.buttons["cantReach.scanAgain"].exists)
        XCTAssertFalse(app.debugDescription.contains("placeholder"))
        shot(app, "060-wireguard-code")
        app.buttons["cantReach.scanAgain"].tap()
        shot(app, "060b-scanner-message")
        scannerMessage(app).tap()
        see(app, "This code is for the WireGuard app", "stays under the closed scanner")
        app.buttons["cantReach.back"].tap()
        XCTAssertTrue(app.buttons["start.scan"].waitForExistence(timeout: wait))
    }

    func test02OnTheVPNTheComputerOffersItself() {
        let app = launch(["AUTOBYTEUS_UI_TEST_SHARED_TEXT": config, "AUTOBYTEUS_UI_TEST_VPN_NODE": "\(standIn)/named"])
        see(app, "Home Mac is on your VPN")
        XCTAssertTrue(app.buttons["start.connectAdded"].exists)
        XCTAssertTrue(app.buttons["start.scanInstead"].exists)
        XCTAssertFalse(app.buttons["start.tryDemo"].exists)
        XCTAssertFalse(app.buttons["start.otherWays"].exists)
        XCTAssertFalse(app.buttons["start.yourNodes"].exists)
        shot(app, "063-offer")
    }

    func test03LookingThenOneMoreCode() {
        let app = launch(["AUTOBYTEUS_UI_TEST_SHARED_TEXT": config, "AUTOBYTEUS_UI_TEST_VPN_NODE": "\(standIn)/slow"])
        see(app, "Looking for your computer on the VPN…")
        XCTAssertTrue(app.buttons["start.scan"].exists)
        XCTAssertFalse(app.buttons["start.tryDemo"].exists)
        shot(app, "062-looking")
        see(app, "One more code to scan")
        XCTAssertTrue(app.buttons["cantReach.scan"].exists)
        XCTAssertFalse(app.buttons["cantReach.scanAgain"].exists)
        shot(app, "064-one-more-code")
    }

    func test04ScannerOverLookingThenItLooksAgain() {
        let app = launch(["AUTOBYTEUS_UI_TEST_SHARED_TEXT": config, "AUTOBYTEUS_UI_TEST_VPN_NODE": "\(standIn)/slow"])
        see(app, "Looking for your computer on the VPN…")
        app.buttons["start.scan"].tap()
        let ok = scannerMessage(app)
        sleep(6)
        XCTAssertFalse(app.staticTexts["One more code to scan"].exists, "nothing changes below the scanner")
        ok.tap()
        see(app, "Looking for your computer on the VPN…", "looks again")
        see(app, "One more code to scan", "no spinner stays")
    }

    func test05BackFromAnotherAppAsksAgain() {
        let app = launch(["AUTOBYTEUS_UI_TEST_SHARED_TEXT": config, "AUTOBYTEUS_UI_TEST_VPN_NODE": "\(standIn)/later-a"])
        see(app, "One more code to scan")
        XCUIDevice.shared.press(.home)
        sleep(2)
        app.activate()
        see(app, "Home Mac is on your VPN")
    }

    func test06BackWhileTheScannerIsOpenWaitsForIt() {
        let app = launch(["AUTOBYTEUS_UI_TEST_SHARED_TEXT": config, "AUTOBYTEUS_UI_TEST_VPN_NODE": "\(standIn)/later-b"])
        see(app, "One more code to scan")
        app.buttons["cantReach.scan"].tap()
        _ = scannerMessage(app)
        XCUIDevice.shared.press(.home)
        sleep(2)
        app.activate()
        let ok = scannerMessage(app)
        sleep(3)
        XCTAssertFalse(app.staticTexts["Home Mac is on your VPN"].exists, "nothing is asked while the scanner is open")
        NSLog("PROBE951 closing the scanner's message")
        print("PROBE951 closing the scanner's message \(Date().timeIntervalSince1970)")
        ok.tap()
        see(app, "Home Mac is on your VPN", "what the return does happens now")
    }

    func test07TailscaleAddressOffTheVPN() {
        let app = launch(["AUTOBYTEUS_UI_TEST_SHARED_TEXT": pairing("https://test-desktop.example-tailnet.ts.net")])
        see(app, "Can’t reach Home Mac")
        see(app, "Turn on Tailscale on this phone.")
        XCTAssertTrue(app.buttons["cantReach.tailscale"].exists)
        XCTAssertTrue(app.buttons["cantReach.retry"].exists)
        XCTAssertTrue(app.buttons["cantReach.scanAgain"].exists)
        shot(app, "065-tailscale-off")
    }

    func test08TailscaleAddressOnTheVPNWithoutAnOffer() {
        let app = launch([
            "AUTOBYTEUS_UI_TEST_SHARED_TEXT": pairing("https://test-desktop.example-tailnet.ts.net"),
            "AUTOBYTEUS_UI_TEST_VPN_NODE": "\(standIn)/nothing",
        ])
        see(app, "This connection uses Tailscale, and WireGuard is on instead. On your computer, open Nodes › Phone Setup and scan its code.")
        XCTAssertTrue(app.buttons["cantReach.scan"].exists)
        XCTAssertTrue(app.buttons["cantReach.retry"].exists)
        XCTAssertFalse(app.buttons["cantReach.tailscale"].exists)
        shot(app, "066-tailscale-on-vpn")
    }

    func test09HomeNetworkAndOtherAddresses() {
        var app = launch(["AUTOBYTEUS_UI_TEST_SHARED_TEXT": pairing("http://test-node.local:8000")])
        see(app, "Connect this phone to the same Wi-Fi as the computer.")
        shot(app, "070-home-network")
        app.terminate()
        app = launch(["AUTOBYTEUS_UI_TEST_SHARED_TEXT": pairing("https://nothing.invalid")])
        see(app, "Home Mac didn’t answer. Check this phone’s network, and that the computer is on and awake.")
        shot(app, "071-other-address")
    }

    func test10OfferWithSavedNodesHasYourNodes() {
        var app = launch(["AUTOBYTEUS_UI_TEST_SHARED_TEXT": pairing(node)])
        XCTAssertTrue(app.webViews.staticTexts["AUTOBYTEUS_FAKE_MOBILE_READY"].waitForExistence(timeout: wait))
        sleep(2)
        app.terminate()
        app = launch(["AUTOBYTEUS_UI_TEST_SHARED_TEXT": config, "AUTOBYTEUS_UI_TEST_VPN_NODE": "\(standIn)/named"], reset: false)
        see(app, "Home Mac is on your VPN")
        XCTAssertTrue(app.buttons["start.yourNodes"].waitForExistence(timeout: wait))
        XCTAssertFalse(app.buttons["start.row.open"].exists, "the offer is the whole screen")
        shot(app, "067-offer-with-nodes")
        app.buttons["start.yourNodes"].tap()
        XCTAssertTrue(app.buttons["start.row.open"].waitForExistence(timeout: wait))
    }

    func test11TwoConnectionsWithOneNameSayTheirWay() {
        var app = launch(["AUTOBYTEUS_UI_TEST_SHARED_TEXT": pairing(node)])
        XCTAssertTrue(app.webViews.staticTexts["AUTOBYTEUS_FAKE_MOBILE_READY"].waitForExistence(timeout: wait))
        sleep(2)
        app.terminate()
        app = launch(["AUTOBYTEUS_UI_TEST_SHARED_TEXT": pairing("http://localhost:29878")], reset: false)
        sleep(6)
        app.terminate()
        app = launch(reset: false)
        XCTAssertTrue(app.webViews.buttons["Switch node"].waitForExistence(timeout: wait))
        app.webViews.buttons["Switch node"].tap()
        XCTAssertTrue(app.buttons.matching(identifier: "start.row.open").element(boundBy: 1).waitForExistence(timeout: wait))
        sleep(3)
        shot(app, "072-two-ways")
    }

    func test13AScannedWireGuardCode() {
        let app = launch(["AUTOBYTEUS_UI_TEST_SCANNED_CODE": config])
        XCTAssertTrue(app.buttons["start.scan"].waitForExistence(timeout: wait))
        app.buttons["start.scan"].tap()
        see(app, "This code is for the WireGuard app")
        XCTAssertFalse(app.debugDescription.contains("placeholder"))
    }

    func test14AWireGuardCodeScannedFromSwitchNodeOverAPage() {
        var app = launch(["AUTOBYTEUS_UI_TEST_SHARED_TEXT": pairing(node)])
        XCTAssertTrue(app.webViews.staticTexts["AUTOBYTEUS_FAKE_MOBILE_READY"].waitForExistence(timeout: wait))
        sleep(2)
        app.terminate()
        app = launch(["AUTOBYTEUS_UI_TEST_SCANNED_CODE": config, "AUTOBYTEUS_UI_TEST_VPN_NODE": "\(standIn)/slow"], reset: false)
        XCTAssertTrue(app.webViews.buttons["Switch node"].waitForExistence(timeout: wait))
        app.webViews.buttons["Switch node"].tap()
        XCTAssertTrue(app.buttons["start.scan"].waitForExistence(timeout: wait))
        app.buttons["start.scan"].tap()
        see(app, "Looking for your computer on the VPN…")
        see(app, "One more code to scan")
        XCTAssertFalse(app.staticTexts["Switch node"].exists, "the list and the page are gone")
        app.buttons["cantReach.back"].tap()
        XCTAssertTrue(app.buttons["start.row.open"].waitForExistence(timeout: wait))
    }

    func test15ConnectOnTheOfferOpensTheNode() {
        let app = launch(["AUTOBYTEUS_UI_TEST_SHARED_TEXT": config, "AUTOBYTEUS_UI_TEST_VPN_NODE": node])
        see(app, "Home Mac is on your VPN")
        app.buttons["start.connectAdded"].tap()
        XCTAssertTrue(app.webViews.staticTexts["AUTOBYTEUS_FAKE_MOBILE_READY"].waitForExistence(timeout: wait))
    }

    /// The node list's own look: a scanner over it ends the look, and closing it starts one again.
    func test12ScannerOverTheListsLook() {
        let app = launch(["AUTOBYTEUS_UI_TEST_VPN_NODE": "\(standIn)/slow"])
        see(app, "Looking for your computer on the VPN…")
        app.buttons["start.scan"].tap()
        let ok = scannerMessage(app)
        sleep(6)
        ok.tap()
        see(app, "Looking for your computer on the VPN…", "the list looks again")
        see(app, "Scan the QR code on your computer", "no spinner stays")
    }
}

/// The share sheet, reached from Safari's own share sheet. Run one at a time, with the app's store read in between.
final class PhoneVpnShareSheetProbe: PhoneVpnProbeBase {
    private let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")

    private func share(_ page: String, button: String) {
        safari.launch()
        safari.open(URL(string: "\(standIn)/\(page)")!)
        let web = safari.webViews.buttons[button]
        XCTAssertTrue(web.waitForExistence(timeout: wait), "the page's button")
        web.tap()
        let extensionCell = safari.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "AutoByteus")).firstMatch
        if !extensionCell.waitForExistence(timeout: 20) {
            print("PROBE951 share sheet:\n" + safari.debugDescription)
            shot(safari, "share-sheet-without-autobyteus")
            XCTFail("AutoByteus is not in the share sheet")
        }
        extensionCell.tap()
        if !safari.staticTexts["share.message"].waitForExistence(timeout: wait) {
            print("PROBE951 after tapping:\n" + safari.debugDescription)
            shot(safari, "share-after-tap")
            XCTFail("no share message")
        }
    }

    func testAShareTheCode() {
        _ = launch()
        XCUIApplication().terminate()
        share("share-code.html", button: "Share the code")
        XCTAssertEqual(safari.staticTexts["share.message"].label, "This code is for the WireGuard app. Scan it there and turn on its switch.")
        XCTAssertFalse(safari.staticTexts["share.preview"].exists, "none of the text is shown")
        shot(safari, "share-wireguard-code")
        safari.buttons["share.done"].tap()
    }

    func testBTheAppKeptNothing() {
        let app = launch(reset: false)
        XCTAssertTrue(app.buttons["start.scan"].waitForExistence(timeout: wait))
        XCTAssertFalse(app.staticTexts["This code is for the WireGuard app"].exists)
    }

    func testCShareAnAddressAsAControl() {
        share("share-address.html", button: "Share the address")
        XCTAssertEqual(safari.staticTexts["share.message"].label, "Saved. Open AutoByteus to use it as an address.")
        shot(safari, "share-address-control")
        safari.buttons["share.done"].tap()
    }

    func testDTheAppUsesTheAddress() {
        let app = launch(reset: false)
        XCTAssertTrue(app.textFields["typeAddress.field"].waitForExistence(timeout: wait))
    }
}
