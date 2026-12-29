import XCTest
final class T: XCTestCase {
  func testAll() {
    for gesture in ["drag", "fling"] { for mode in ["control", "wait"] { for round in 1...4 {
      let app = XCUIApplication(); app.launchEnvironment["PAGE"] = "?mode=\(mode)&gesture=\(gesture)&round=\(round)"; app.launch()
      XCTAssertTrue(app.staticTexts["READY"].waitForExistence(timeout: 30))
      let w = app.webViews.firstMatch
      let a = w.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.3)), b = w.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.75))
      if gesture == "drag" { a.press(forDuration: 0.05, thenDragTo: b, withVelocity: 180, thenHoldForDuration: 0.4) }
      else { a.press(forDuration: 0.02, thenDragTo: b, withVelocity: 1800, thenHoldForDuration: 0) }
      XCTAssertTrue(app.staticTexts["DONE"].waitForExistence(timeout: 30)); app.terminate()
    } } }
  }
}
