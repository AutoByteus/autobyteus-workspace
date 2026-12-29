import XCTest

final class T: XCTestCase {
  func testAll() {
    continueAfterFailure = true
    for round in 1...2 {
      let app = XCUIApplication()
      app.launchEnvironment["PAGE"] = "?round=\(round)"
      app.launch()
      guard app.staticTexts["READY"].waitForExistence(timeout: 150) else { XCTFail("not ready"); continue }
      let web = app.webViews.firstMatch
      let at = { (y: Double) in web.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: y)) }
      for n in 0..<60 {
        let down = n % 4 < 2
        at(down ? 0.35 : 0.65).press(forDuration: 0.02, thenDragTo: at(down ? 0.65 : 0.35), withVelocity: 400, thenHoldForDuration: 0.3)
      }
      XCTAssertTrue(app.staticTexts["DONE"].waitForExistence(timeout: 200), "no DONE")
      app.terminate()
    }
  }
}
