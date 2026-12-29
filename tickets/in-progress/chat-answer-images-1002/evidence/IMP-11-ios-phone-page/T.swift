import XCTest

final class T: XCTestCase {
  func testAll() {
    continueAfterFailure = true
    for (gesture, modes) in [("drag", ["app", "app", "spacer", "none"]), ("fling", ["app", "app", "app", "spacer", "none"]), ("atlatest", ["app", "app"])] {
      for (round, mode) in modes.enumerated() {
        let app = XCUIApplication()
        app.launchEnvironment["PAGE"] = "?mode=\(mode)&gesture=\(gesture)&round=\(round + 1)"
        app.launch()
        guard app.staticTexts["READY"].waitForExistence(timeout: 120) else {
          let shot = XCTAttachment(screenshot: app.screenshot()); shot.lifetime = .keepAlways; add(shot)
          XCTFail("not ready: \(gesture) \(mode)"); app.terminate(); continue
        }
        let web = app.webViews.firstMatch
        let from = web.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.3))
        if gesture == "drag" { from.press(forDuration: 0.05, thenDragTo: web.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.7)), withVelocity: 160, thenHoldForDuration: 0.4) }
        else if gesture == "fling" { from.press(forDuration: 0.02, thenDragTo: web.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.7)), withVelocity: 1800, thenHoldForDuration: 0) }
        // At the latest message: the finger stays on the feed for some 3 s and moves only 12 points.
        else { from.press(forDuration: 0.05, thenDragTo: from.withOffset(CGVector(dx: 0, dy: 12)), withVelocity: 6, thenHoldForDuration: 1) }
        XCTAssertTrue(app.staticTexts["DONE"].waitForExistence(timeout: 60), "\(gesture) \(mode)")
        let shot = XCTAttachment(screenshot: app.screenshot()); shot.name = "\(gesture)-\(mode)-\(round + 1)"; shot.lifetime = .keepAlways; add(shot)
        app.terminate()
      }
    }
  }
}
