import XCTest
final class LaunchTests: XCTestCase {
    override func setUp() { continueAfterFailure = false }

    /// Settles a launch: XCTest's own infrastructure messages are tolerated once, then a strict launch.
    func launchTolerant(_ app: XCUIApplication) {
        let options = XCTExpectedFailure.Options()
        options.isStrict = false
        var hit = false
        options.issueMatcher = { issue in
            let text = issue.compactDescription
            let ours = text.contains("Failed to terminate") || text.contains("does not have a process ID")
            NSLog("PROTO issue type=%ld ours=%d text=%@", issue.type.rawValue, ours ? 1 : 0, text)
            if ours { hit = true }
            return ours
        }
        continueAfterFailure = true
        XCTExpectFailure("slow simulator", options: options) { app.launch() }
        continueAfterFailure = false
        NSLog("PROTO after first launch hit=%d state=%ld", hit ? 1 : 0, app.state.rawValue)
        if hit { app.launch() }
    }
    func testA() { let a = XCUIApplication(); launchTolerant(a); XCTAssertTrue(a.staticTexts["ready"].waitForExistence(timeout: 30)) }
    func testB() { let a = XCUIApplication(); NSLog("PROTO B START"); sleep(3); launchTolerant(a); XCTAssertTrue(a.staticTexts["ready"].waitForExistence(timeout: 30)); NSLog("PROTO B END") }
    func testD() { let a = XCUIApplication(); a.terminate(); NSLog("PROTO B START"); sleep(3); launchTolerant(a); XCTAssertTrue(a.staticTexts["ready"].waitForExistence(timeout: 30)); NSLog("PROTO D END") }
    func testE_falseAfterTolerated() { let a = XCUIApplication(); NSLog("PROTO B START"); sleep(3); launchTolerant(a); XCTAssertTrue(a.staticTexts["not there"].waitForExistence(timeout: 3)); NSLog("PROTO must not be reached") }
    func testC_crash() { let a = XCUIApplication(); a.launchEnvironment["CRASH"] = "1"; launchTolerant(a); XCTAssertTrue(a.staticTexts["ready"].waitForExistence(timeout: 10)) }
}
