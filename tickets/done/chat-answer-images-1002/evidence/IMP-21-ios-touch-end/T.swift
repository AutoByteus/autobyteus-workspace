import XCTest

final class T: XCTestCase {
  func testAll() {
    continueAfterFailure = true
    for (index, round) in [("LATEST", "rest"), ("LATEST", "rest"), ("LATEST", "rest"), ("LATEST", "hold"), ("LATEST", "swipe"), ("ABOVE", "rest"), ("ABOVE", "rest"), ("ABOVE", "rest"), ("ABOVE", "rest"), ("ABOVE", "hold"), ("ABOVE", "swipe")].enumerated() {
      let (place, gesture) = round
      let app = XCUIApplication()
      app.launchEnvironment["PAGE"] = "?round=\(index + 1)"
      app.launch()
      guard app.staticTexts["READY"].waitForExistence(timeout: 150) else { XCTFail("not ready: \(round)"); app.terminate(); continue }
      let web = app.webViews.firstMatch
      let at = { (y: Double) in web.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: y)) }
      // Above: the person leaves the latest message with a swipe; when the gesture is not "swipe", a resting touch follows.
      if place == "ABOVE" { at(0.35).press(forDuration: 0.02, thenDragTo: at(0.65), withVelocity: 400, thenHoldForDuration: 0.3) }
      if gesture != "swipe" { at(0.55).press(forDuration: gesture == "hold" ? 1.5 : 0.4) }
      if place == "LATEST" && gesture == "swipe" { at(0.6).press(forDuration: 0.02, thenDragTo: at(0.45), withVelocity: 300, thenHoldForDuration: 0.1) }
      XCTAssertTrue(app.staticTexts["DONE"].waitForExistence(timeout: 90), "no DONE: \(round)")
      app.terminate()
    }
  }
}
