import XCTest

final class T: XCTestCase {
  func testAll() {
    continueAfterFailure = true
    // <gesture>-<place>: rest = a finger held 0.4 s, swipe = a short swipe, both on text being written. latest = at the
    // latest message; above = the reader has swiped toward earlier messages (the finger moves down).
    let rounds = (ProcessInfo.processInfo.environment["ROUNDS"] ?? "").split(separator: ",").map(String.init)
    XCTAssertFalse(rounds.isEmpty, "no ROUNDS")
    for (index, round) in rounds.enumerated() {
      let parts = round.split(separator: "-").map(String.init)
      let (gesture, place) = (parts[0], parts[1])
      let app = XCUIApplication()
      app.launchEnvironment["PAGE"] = "?gesture=\(gesture)&place=\(place)&round=\(index + 1)"
      app.launch()
      guard app.staticTexts["READY"].waitForExistence(timeout: 180) else { XCTFail("not ready: \(round)"); app.terminate(); continue }
      let web = app.webViews.firstMatch
      let at = { (y: Double) in web.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: y)) }
      let back = { at(0.35).press(forDuration: 0.02, thenDragTo: at(0.7), withVelocity: 300, thenHoldForDuration: 0.3) }
      if gesture == "rest" {
        if place == "above" { back(); Thread.sleep(forTimeInterval: 0.7) }
        at(0.55).press(forDuration: 0.4)
      } else if gesture == "swipe" {
        if place == "above" { back() }
        else { at(0.6).press(forDuration: 0.02, thenDragTo: at(0.45), withVelocity: 300, thenHoldForDuration: 0.3) }
      }
      XCTAssertTrue(app.staticTexts["DONE"].waitForExistence(timeout: 90), "no DONE: \(round)")
      app.terminate()
    }
  }
}
