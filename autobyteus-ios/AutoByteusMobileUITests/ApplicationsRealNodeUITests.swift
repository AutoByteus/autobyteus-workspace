import XCTest

/// autobyteus-781 on the iOS simulator against a real node (API/E2E; AC-001, AC-002, AC-006, AC-007, AC-008 in the real
/// WKWebView): the node is `tickets/…/autobyteus-781-applications-on-phone/evidence/api-e2e/native-apps-node.mjs` (this
/// worktree's built node with the public list's Lead Radar and Proofline and the phone probe's link application), started
/// with this computer's LAN address (a pairing link may not name a loopback host). Skipped unless
/// `TEST_RUNNER_AUTOBYTEUS_781_REAL_NODE_INFO` names its `stack-info.json` and `TEST_RUNNER_AUTOBYTEUS_781_REAL_NODE_SECRETS`
/// its secrets file (the one-time pairing link, read here only and never printed). The tests run in name order on one
/// fresh stack: `test0…` pairs through the app's `autobyteus://` link, the others reopen the saved node. The link test
/// checks that a tap inside an application's sandboxed frame carries its user activation to the phone page (the link
/// opener refuses a request without one) and that Open hands the address to Safari. Screenshots are kept as attachments
/// (`xcrun xcresulttool export attachments`). With `TEST_RUNNER_AUTOBYTEUS_781_LANDSCAPE=1` the tests run in landscape
/// (the iPad's two panes).
final class ApplicationsRealNodeUITests: XCTestCase {
    private let timeout: TimeInterval = 90

    override func setUp() { continueAfterFailure = false }

    /// The pairing link opened through the app's URL scheme, then the Applications list (AC-001).
    func test0PairsAndListsTheApplications() throws {
        let app = try launchAndPair()
        openApplicationsFromMenu(app)
        for name in ["Lead Radar", "Proofline", "Phone Probe"] {
            XCTAssertTrue(row(app, name).waitForExistence(timeout: timeout), "\(name) is listed")
        }
        XCTAssertTrue(row(app, "Lead Radar").label.hasSuffix("Running"), "Lead Radar is marked Running (\(row(app, "Lead Radar").label))")
        keep(app, "781-ios-applications-list")
    }

    /// Lead Radar, running: a tap opens its page full screen (AC-002); the page's own heading shows.
    func testAOpensLeadRadar() throws {
        let app = try openApplications()
        row(app, "Lead Radar").tap()
        XCTAssertTrue(webText(app, "Find people who need your product").waitForExistence(timeout: timeout), "Lead Radar's own page in its frame")
        Thread.sleep(forTimeInterval: 3)
        keep(app, "781-ios-lead-radar")
        mark("lead-radar-open")
    }

    /// Proofline, stopped: a tap starts it ("Starting Proofline…") and opens its page (AC-006); then ⋮ › Reload page gives a
    /// fresh page of it (AC-008).
    func testBStartsProoflineAndReloadsIt() throws {
        let app = try openApplications()
        row(app, "Proofline").tap()
        mark("proofline-tap")
        XCTAssertTrue(webText(app, "Drug-target diligence").waitForExistence(timeout: timeout), "Proofline's own page in its frame")
        mark("proofline-open")
        keep(app, "781-ios-proofline")
        // A live dossier over Proofline's `/dossier` WebSocket (AC-002). The node's Nebius key is a made-up value, so the run
        // ends with the backend's own refusal; a socket that fails shows "The connection was interrupted" instead.
        let target = app.webViews.textFields.matching(NSPredicate(format: "placeholderValue BEGINSWITH 'Gene symbol' OR label BEGINSWITH 'Target'")).firstMatch
        XCTAssertTrue(target.waitForExistence(timeout: 20), "Proofline's target field")
        target.tap()
        target.typeText("KRAS")
        app.webViews.buttons["Build dossier"].tap()
        mark("proofline-dossier")
        let interrupted = app.webViews.staticTexts["The connection was interrupted. Please try again."]
        // The backend's answer over the socket: the model service refused the made-up key.
        let answer = app.webViews.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'Model service returned'")).firstMatch
        XCTAssertTrue(wait(120) { answer.exists || interrupted.exists }, "the live run ended")
        Thread.sleep(forTimeInterval: 1)
        keep(app, "781-ios-proofline-live-run")
        XCTAssertTrue(answer.exists && !interrupted.exists, "the dossier's WebSocket worked: the backend's own answer arrived (\(answer.label)), not an interrupted connection")
        mark("proofline-live-run-answered")
        let more = labelled(app, "More")
        XCTAssertTrue(more.waitForExistence(timeout: 20), "the ⋮ of the open application")
        more.tap()
        let reload = labelled(app, "Reload page")
        XCTAssertTrue(reload.waitForExistence(timeout: 10), "⋮ › Reload page")
        reload.tap()
        mark("proofline-reload")
        XCTAssertTrue(webText(app, "Drug-target diligence").waitForExistence(timeout: timeout), "Proofline's page again")
        keep(app, "781-ios-proofline-reloaded")
    }

    /// Phone Probe: its query, route WebSocket and a notification work in WKWebView; then a tap on a button inside the application's frame asks for an outside link: the phone asks first (Cancel stays),
    /// and Open hands the address to Safari (AC-007).
    func testCAnOutsideLinkOpensInSafari() throws {
        let app = try openApplications()
        row(app, "Phone Probe").tap()
        let button = app.webViews.buttons["Open the outside link"]
        XCTAssertTrue(button.waitForExistence(timeout: timeout), "the probe page's link button")
        // The page's backend query, its WebSocket route and a notification, in WKWebView under the page pass (AC-002).
        for name in ["Ping", "Echo", "Notify"] { app.webViews.buttons[name].tap(); Thread.sleep(forTimeInterval: 1) }
        let worked = app.webViews.staticTexts.matching(NSPredicate(format: "label CONTAINS %@ AND label CONTAINS %@ AND NOT (label CONTAINS %@)", "\"pong\":true", "echo:hello-781", "\"n\":0")).firstMatch
        XCTAssertTrue(worked.waitForExistence(timeout: 30), "the probe page's query, socket and notification answered")
        keep(app, "781-ios-probe-page-worked")
        button.tap()
        let question = app.webViews.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'Open ' AND label ENDSWITH 'in your browser?'")).firstMatch
        XCTAssertTrue(question.waitForExistence(timeout: 15), "the phone asks before opening the link")
        keep(app, "781-ios-link-question")
        app.webViews.buttons["Cancel"].tap()
        XCTAssertTrue(wait(10) { !question.exists }, "Cancel closes the question")
        Thread.sleep(forTimeInterval: 3.5) // a request within 3 s of a Cancel is refused (the quiet time)
        button.tap()
        XCTAssertTrue(question.waitForExistence(timeout: 15), "asked again")
        Thread.sleep(forTimeInterval: 1) // Open ignores input for its first 500 ms
        mark("link-open")
        app.webViews.buttons["Open"].tap()
        // The shell hands http(s) links to Safari (its Safari view, `ExternalActions.openExternal`, or the Safari app):
        // the outside page's own heading shows outside the application's WebView.
        let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
        let outside = NSPredicate(format: "label == 'Outside link 781'")
        XCTAssertTrue(wait(30) { app.staticTexts.matching(outside).firstMatch.exists || safari.state == .runningForeground },
                      "Safari shows the outside link")
        XCTAssertFalse(app.webViews.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'Open ' AND label ENDSWITH 'in your browser?'")).firstMatch.exists,
                       "the question closed")
        Thread.sleep(forTimeInterval: 2)
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = "781-ios-link-in-safari"
        shot.lifetime = .keepAlways
        add(shot)
        app.activate()
    }

    // MARK: Helpers

    private struct Stack { let info: [String: Any]; let pairingLink: String }

    private func stack() throws -> Stack {
        let environment = ProcessInfo.processInfo.environment
        guard let infoPath = environment["AUTOBYTEUS_781_REAL_NODE_INFO"], let secretsPath = environment["AUTOBYTEUS_781_REAL_NODE_SECRETS"] else {
            throw XCTSkip("Start native-apps-node.mjs and set TEST_RUNNER_AUTOBYTEUS_781_REAL_NODE_INFO and _SECRETS.")
        }
        let info = try JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath: infoPath))) as? [String: Any] ?? [:]
        let secrets = try JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath: secretsPath))) as? [String: Any] ?? [:]
        guard let link = secrets["lanPairingLink"] as? String else { throw XCTSkip("no pairing link in the secrets file") }
        return Stack(info: info, pairingLink: link)
    }

    private var landscape: Bool { ProcessInfo.processInfo.environment["AUTOBYTEUS_781_LANDSCAPE"] == "1" }

    /// A fresh app given the pairing link through its URL scheme (`autobyteus://open?input=<link>`), as a shared link.
    private func launchAndPair() throws -> XCUIApplication {
        let stack = try stack()
        XCUIDevice.shared.orientation = landscape ? .landscapeLeft : .portrait
        let app = XCUIApplication()
        app.launchEnvironment["AUTOBYTEUS_CONNECTION_TIMEOUT_SECONDS"] = "60"
        app.launchEnvironment["AUTOBYTEUS_RESET_SAVED_NODES"] = "1"
        app.launch()
        var components = URLComponents()
        components.scheme = "autobyteus"
        components.host = "open"
        components.queryItems = [URLQueryItem(name: "input", value: stack.pairingLink)]
        XCUIDevice.shared.system.open(components.url!)
        // iOS asks before a link opens an app ("Open in “AutoByteus”?"): Open, as a person does.
        let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let open = springboard.buttons["Open"]
        if open.waitForExistence(timeout: 10) { open.tap() }
        return app
    }

    /// The app with the node it paired with earlier (the pairing link is one-time), on its Applications list.
    private func openApplications() throws -> XCUIApplication {
        _ = try stack()
        XCUIDevice.shared.orientation = landscape ? .landscapeLeft : .portrait
        let app = XCUIApplication()
        app.launchEnvironment["AUTOBYTEUS_CONNECTION_TIMEOUT_SECONDS"] = "60"
        app.launch()
        openApplicationsFromMenu(app)
        XCTAssertTrue(row(app, "Phone Probe").waitForExistence(timeout: timeout), "the Applications list")
        return app
    }

    /// Applications is a row of the run list's menu (autobyteus-902).
    private func openApplicationsFromMenu(_ app: XCUIApplication) {
        let menu = labelled(app, "Menu")
        XCTAssertTrue(menu.waitForExistence(timeout: timeout), "the run list's menu button")
        menu.tap()
        let applications = labelled(app, "Applications")
        XCTAssertTrue(applications.waitForExistence(timeout: 10), "the menu's Applications")
        applications.tap()
    }

    private func row(_ app: XCUIApplication, _ name: String) -> XCUIElement {
        app.webViews.buttons.matching(NSPredicate(format: "label == %@ OR label BEGINSWITH %@", name, "\(name),")).firstMatch
    }

    private func webText(_ app: XCUIApplication, _ text: String) -> XCUIElement {
        app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@ AND NOT (label BEGINSWITH %@)", text, "\(text),")).element(boundBy: 0)
    }

    /// A web element by its accessible name, whatever role WebKit gives it (a menu item is not always a button).
    private func labelled(_ app: XCUIApplication, _ label: String) -> XCUIElement {
        app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", label)).firstMatch
    }

    private func keep(_ app: XCUIApplication, _ name: String) {
        let shot = XCTAttachment(screenshot: app.screenshot())
        shot.name = name
        shot.lifetime = .keepAlways
        add(shot)
    }

    private func mark(_ event: String) { print("MARK \(event) \(Int(Date().timeIntervalSince1970 * 1000))") }

    private func wait(_ timeout: TimeInterval, until condition: @escaping () -> Bool) -> Bool {
        let deadline = Date().addingTimeInterval(timeout)
        while Date() < deadline {
            if condition() { return true }
            Thread.sleep(forTimeInterval: 0.1)
        }
        return false
    }
}
