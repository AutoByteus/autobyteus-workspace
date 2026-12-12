// API-12: temporary methods inserted in a copy of ApplicationsRealNodeUITests after its setUp, before private helpers.
func testPair() throws {
    let app = try launchAndPair()
    XCTAssertTrue(app.webViews.buttons["Applications"].waitForExistence(timeout: timeout))
    app.webViews.buttons["Applications"].tap()
    XCTAssertTrue(row(app, "Lead Radar").waitForExistence(timeout: timeout))
    keep(app, "API-12-ios-paired")
}
func configure(_ name: String) throws -> XCUIApplication {
    let app = try openApplications()
    row(app, name).tap()
    let more = labelled(app, "More")
    XCTAssertTrue(more.waitForExistence(timeout: 40))
    Thread.sleep(forTimeInterval: 3)
    more.tap()
    let configure = labelled(app, "Configure")
    XCTAssertTrue(configure.waitForExistence(timeout: 15))
    configure.tap()
    return app
}
func testLead() throws {
    let app = try configure("Lead Radar")
    let web = app.webViews.firstMatch
    func setting(_ name: String) -> XCUIElement {
        app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", name + " ")).firstMatch
    }
    let tone = setting("Draft tone")
    keep(app,"API-12-ios-configure")
    XCTAssertTrue(tone.waitForExistence(timeout: 10))
    Thread.sleep(forTimeInterval: 2)
    keep(app,"API-12-ios-rows")
    XCTAssertFalse(labelled(app,"Save").exists)
    web.swipeUp()
    Thread.sleep(forTimeInterval: 1)
    keep(app,"API-12-ios-help")
    XCTAssertTrue(tone.isHittable)
    tone.tap()
    let professional = labelled(app,"Professional")
    XCTAssertTrue(professional.waitForExistence(timeout: 10))
    keep(app,"API-12-ios-choices")
    professional.tap()
    let sites = setting("Sites to search")
    XCTAssertTrue(sites.waitForExistence(timeout: 10))
    XCTAssertTrue(sites.label.contains("All 9"))
    sites.tap()
    let reddit = labelled(app,"Reddit")
    XCTAssertTrue(reddit.waitForExistence(timeout: 10))
    keep(app,"API-12-ios-sites")
    reddit.tap()
    XCTAssertTrue(webText(app,"8 of 9 chosen").waitForExistence(timeout: 10))
    keep(app,"API-12-ios-sites-changed")
    labelled(app,"Done").tap()
    XCTAssertTrue(wait(10) { sites.label.contains("8 of 9") })
    keep(app,"API-12-ios-save")
    setting("Your name in the disclosure line").tap()
    let input = app.webViews.textFields.firstMatch
    XCTAssertTrue(input.waitForExistence(timeout: 10))
    input.tap()
    input.typeText("Ryan")
    keep(app,"API-12-ios-name")
    labelled(app,"Done").tap()
    let save = labelled(app,"Save")
    XCTAssertTrue(save.waitForExistence(timeout: 10))
    save.tap()
    XCTAssertTrue(wait(20) { !save.exists })
    keep(app,"API-12-ios-saved")
}
func testOther() throws {
    let app = try configure("Phone Probe")
    XCTAssertTrue(webText(app,"Greeting").waitForExistence(timeout: 30))
    Thread.sleep(forTimeInterval: 2)
    keep(app,"API-12-ios-other")
}
