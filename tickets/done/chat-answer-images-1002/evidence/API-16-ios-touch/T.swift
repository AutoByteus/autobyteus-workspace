import XCTest

final class T: XCTestCase {
  func testAll() {
    continueAfterFailure = true
    // rest = a finger held 0.4 s; swipe = a short upward swipe; tap = a quick tap; all on text being written.
    // still = the same hold on text that is already finished; none = no touch.
    for (index, gesture) in ["rest", "swipe", "tap", "still", "none", "rest", "swipe"].enumerated() {
      let app = XCUIApplication()
      app.launchEnvironment["PAGE"] = "?gesture=\(gesture)&round=\(index + 1)"
      app.launch()
      guard app.staticTexts["READY"].waitForExistence(timeout: 150) else { XCTFail("not ready: \(gesture)"); app.terminate(); continue }
      let web = app.webViews.firstMatch
      let at = { (y: Double) in web.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: y)) }
      if gesture == "rest" { at(0.55).press(forDuration: 0.4) }
      else if gesture == "swipe" { at(0.6).press(forDuration: 0.02, thenDragTo: at(0.45), withVelocity: 300, thenHoldForDuration: 0.1) }
      else if gesture == "tap" { at(0.55).tap() }
      else if gesture == "still" { at(0.14).press(forDuration: 0.4) }
      if gesture != "none" {
        XCTAssertTrue(app.staticTexts["AGAIN"].waitForExistence(timeout: 90), "no AGAIN: \(gesture)")
        at(0.3).press(forDuration: 0.1)
      }
      XCTAssertTrue(app.staticTexts["DONE"].waitForExistence(timeout: 90), "no DONE: \(gesture)")
      app.terminate()
    }
  }
}
