import XCTest

/// phone-setup-followups PFU-002 (REQ-001…003; AC-001…003). Proves the app's own plain-`http://` requests (the status
/// check before pairing, used here through "Type an address") reach a fake node at loopback aliases in the four
/// private ranges Phone Setup offers (Tailscale, VPN, Same Wi-Fi/LAN), while a public-looking address is still refused
/// by ATS. Red on the base: before the `NSExceptionDomains` keys exist, the open addresses fail the same way as the
/// refused one.
///
/// Driven by `scripts/ios-transport-check.sh`, which adds the lo0 aliases, starts
/// `fake-mobile-server.py --host 0.0.0.0`, host-`curl`s every alias first (so a "Can't reach" here can only be the
/// app's ATS, never an unreachable alias), then runs this class alone
/// (`-only-testing:AutoByteusMobileUITests/PrivateAddressTransportUITests`). Skipped from the smoke run
/// (`ios-simulator-smoke.sh -skip-testing`).
final class PrivateAddressTransportUITests: XCTestCase {
    private let fakeMobileMarker = "AUTOBYTEUS_FAKE_MOBILE_READY"
    /// Debug-only app override of the production connection-check timeout (AppShellCoordinator).
    private let connectionTimeoutSeconds: TimeInterval = 60
    private let uiReadyTimeout: TimeInterval = 30
    private let pageLoadTimeout: TimeInterval = 60
    private let maxToggleAttempts = 3

    func testPrivateAddressesOpenAndAPublicLookingAddressIsRefused() throws {
        let openAddresses = try requiredAddressList(for: "AUTOBYTEUS_TRANSPORT_OPEN_ADDRESSES")
        let refusedAddress = try requiredAddress(for: "AUTOBYTEUS_TRANSPORT_REFUSED_ADDRESS")

        for address in openAddresses {
            let app = launchApp(resetSavedNodes: true)
            connect(app: app, nodeURL: "http://\(address)/mobile")
            assertFakeMobileLoaded(in: app, attachmentName: "transport-open-\(sanitized(address))")
            app.terminate()
        }

        let app = launchApp(resetSavedNodes: true)
        connect(app: app, nodeURL: "http://\(refusedAddress)/mobile")
        assertRefused(in: app, attachmentName: "transport-refused")
    }

    private func launchApp(resetSavedNodes: Bool) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchEnvironment["AUTOBYTEUS_CONNECTION_TIMEOUT_SECONDS"] = String(Int(connectionTimeoutSeconds))
        if resetSavedNodes {
            app.launchEnvironment["AUTOBYTEUS_RESET_SAVED_NODES"] = "1"
        }
        app.launch()
        return app
    }

    private func requiredAddressList(for key: String) throws -> [String] {
        let raw = try requiredConfiguredValue(for: key)
        let addresses = raw.split(separator: ",").map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
        guard !addresses.isEmpty else {
            try fail("\(key) must list at least one address.")
            return []
        }
        return addresses
    }

    private func requiredAddress(for key: String) throws -> String {
        try requiredConfiguredValue(for: key)
    }

    private func requiredConfiguredValue(for key: String) throws -> String {
        if let value = configuredValue(for: key), !value.isEmpty {
            return value
        }
        try fail("Set \(key) through the UI test Info.plist build setting to run the private-address transport check.")
        return ""
    }

    private func fail(_ message: String) throws {
        if transportTestsRequired {
            XCTFail(message)
            throw SkipConfigurationError.missingSetting
        }
        throw XCTSkip(message)
    }

    private var transportTestsRequired: Bool {
        configuredValue(for: "AUTOBYTEUS_TRANSPORT_TESTS_REQUIRED") == "1"
    }

    private func configuredValue(for key: String) -> String? {
        let value = Bundle(for: Self.self).object(forInfoDictionaryKey: key) as? String
        let trimmed = value?.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let trimmed, !trimmed.isEmpty, !trimmed.hasPrefix("$(") else { return nil }
        return trimmed
    }

    /// Same "Other ways to connect › Type an address" path as the smoke tests (autobyteus-279).
    private func connect(app: XCUIApplication, nodeURL: String) {
        tapWhenHittable(app.buttons["start.otherWays"], name: "Other ways to connect")
        tapWhenHittable(app.buttons["start.typeAddress"], name: "Type an address")
        let input = app.textFields["typeAddress.field"]
        XCTAssertTrue(waitUntil(input, matches: "exists == true AND hittable == true", timeout: uiReadyTimeout),
                      "Address field should be visible and hittable")
        if !waitUntil(input, matches: "hasKeyboardFocus == true", timeout: 5) { input.tap() }
        XCTAssertTrue(waitUntil(input, matches: "hasKeyboardFocus == true", timeout: uiReadyTimeout),
                      "Address field should have keyboard focus before typing")
        input.typeText(nodeURL)
        XCTAssertTrue(waitUntil(input, matches: NSPredicate(format: "value CONTAINS %@", nodeURL), timeout: uiReadyTimeout),
                      "Address field should contain the typed node URL before Connect")
        if nodeURL.lowercased().hasPrefix("http://") {
            let acknowledgement = app.switches["typeAddress.httpAcknowledgement"]
            turnOn(acknowledgement, name: "HTTP acknowledgement switch")
            XCTAssertTrue(isOn(acknowledgement), "HTTP acknowledgement switch should be on before Connect")
        }
        tapWhenHittable(app.buttons["typeAddress.connect"], name: "Connect button")
    }

    private func turnOn(_ toggle: XCUIElement, name: String) {
        for _ in 0..<maxToggleAttempts {
            XCTAssertTrue(waitUntil(toggle, matches: "exists == true AND hittable == true", timeout: uiReadyTimeout),
                          "\(name) should be visible and hittable")
            if isOn(toggle) { return }
            toggle.tap()
            if waitUntil(toggle, matches: "value == '1'", timeout: uiReadyTimeout) { return }
        }
    }

    private func isOn(_ toggle: XCUIElement) -> Bool {
        toggle.value as? String == "1"
    }

    private func assertFakeMobileLoaded(in app: XCUIApplication, attachmentName: String) {
        XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: pageLoadTimeout), "Expected WebView to exist")
        let marker = app.webViews.staticTexts[fakeMobileMarker]
        XCTAssertTrue(marker.waitForExistence(timeout: pageLoadTimeout), "Expected fake /mobile marker to be visible in WKWebView")
        attachScreenshot(from: app, name: attachmentName)
    }

    /// ATS refuses the request before any connection attempt, so the app's own "Can't reach" diagnostic appears
    /// (autobyteus-279: no error text, just the plain reason).
    private func assertRefused(in app: XCUIApplication, attachmentName: String) {
        let title = app.staticTexts["cantReach.title"]
        XCTAssertTrue(title.waitForExistence(timeout: connectionTimeoutSeconds + uiReadyTimeout), "Expected Can't reach")
        XCTAssertTrue(title.label.hasPrefix("Can’t reach"), "Expected Can't reach <node>, got \(title.label)")
        attachScreenshot(from: app, name: attachmentName)
    }

    private func tapWhenHittable(_ element: XCUIElement, name: String) {
        XCTAssertTrue(waitUntil(element, matches: "exists == true AND hittable == true", timeout: uiReadyTimeout),
                      "\(name) should be visible and hittable")
        element.tap()
    }

    private func waitUntil(_ element: XCUIElement, matches predicateFormat: String, timeout: TimeInterval) -> Bool {
        waitUntil(element, matches: NSPredicate(format: predicateFormat), timeout: timeout)
    }

    private func waitUntil(_ element: XCUIElement, matches predicate: NSPredicate, timeout: TimeInterval) -> Bool {
        let expectation = XCTNSPredicateExpectation(predicate: predicate, object: element)
        return XCTWaiter().wait(for: [expectation], timeout: timeout) == .completed
    }

    private func attachScreenshot(from app: XCUIApplication, name: String) {
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }

    private func sanitized(_ address: String) -> String {
        address.replacingOccurrences(of: ":", with: "-").replacingOccurrences(of: ".", with: "-")
    }

    private enum SkipConfigurationError: Error {
        case missingSetting
    }
}
