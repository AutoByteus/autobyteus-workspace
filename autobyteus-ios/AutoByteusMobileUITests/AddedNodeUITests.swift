import XCTest

/// autobyteus-945: the computer that has just added the phone to its VPN, offered on the node list. The fake node is
/// started with `--added-phone-name "Home Mac"`, and the app takes it as the computer at 10.94.0.1
/// (`AUTOBYTEUS_UI_TEST_VPN_NODE`, debug builds).
final class AddedNodeUITests: XCTestCase {
    private let timeout: TimeInterval = 60

    func testOffersTheComputerConnectsOnTapAndOffersItAboveSavedNodes() throws {
        let app = XCUIApplication()
        app.launchEnvironment["AUTOBYTEUS_UI_TEST_VPN_NODE"] = try fakeNodeOrigin()
        app.launchEnvironment["AUTOBYTEUS_CONNECTION_TIMEOUT_SECONDS"] = String(Int(timeout))
        app.launchEnvironment["AUTOBYTEUS_RESET_SAVED_NODES"] = "1"
        app.launch()

        XCTAssertTrue(app.staticTexts["Home Mac is on your VPN"].waitForExistence(timeout: timeout))
        XCTAssertTrue(app.staticTexts["Connect only if this is your computer."].exists)
        XCTAssertTrue(app.buttons["start.scanInstead"].exists)
        XCTAssertFalse(app.buttons["start.tryDemo"].exists)
        attachScreenshot(from: app, name: "added-phone-found")

        // Nothing connects before this tap.
        XCTAssertFalse(app.webViews.firstMatch.exists)
        app.buttons["start.connectAdded"].tap()
        XCTAssertTrue(app.webViews.staticTexts["AUTOBYTEUS_FAKE_MOBILE_READY"].waitForExistence(timeout: timeout))
        attachScreenshot(from: app, name: "added-phone-connected")

        app.webViews.buttons["Switch node"].tap()
        XCTAssertTrue(app.buttons["start.foundRow"].waitForExistence(timeout: timeout))
        XCTAssertTrue(app.staticTexts["FOUND ON YOUR VPN"].exists)
        XCTAssertTrue(app.staticTexts["YOUR NODES"].exists)
        attachScreenshot(from: app, name: "added-phone-above-saved-nodes")
    }

    private func fakeNodeOrigin() throws -> String {
        let configured = Bundle(for: Self.self).object(forInfoDictionaryKey: "AUTOBYTEUS_TEST_NODE_URL") as? String ?? ""
        guard let url = URL(string: configured), let scheme = url.scheme, let host = url.host, let port = url.port else {
            throw XCTSkip("Set AUTOBYTEUS_TEST_NODE_URL to a fake node started with --added-phone-name \"Home Mac\".")
        }
        return "\(scheme)://\(host):\(port)"
    }

    private func attachScreenshot(from app: XCUIApplication, name: String) {
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }
}
