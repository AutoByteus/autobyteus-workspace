import Foundation
setvbuf(stdout, nil, _IOLBF, 0)
let rounds = Int(CommandLine.arguments[1])!, width = Int(CommandLine.arguments[2])!
actor Tally { var bad = 0, split = 0, badSplit = 0, done = 0
  func add(_ nilLink: Bool, _ s: Bool) { done += 1; if nilLink { bad += 1 }; if s { split += 1 }; if nilLink && s { badSplit += 1 } } }
let t = Tally()
await withTaskGroup(of: Void.self) { g in
  for w in 0..<width { g.addTask {
    for _ in 0..<(rounds/width) {
      guard let node = try? TinyHTTPListener(handle: { _ in (200, ["Content-Type": "application/json"], Data(#"{"mobileUrl":"http://x/mobile?pairing=abc"}"#.utf8)) }) else { continue }
      let f = AddedNodeFinder(addresses: { [] }, origin: node.origin, timeoutSeconds: 2)
      let link = await f.pairingLink()
      await t.add(link == nil, node.bodyMissing)
      node.stop()
    } } } }
print("rounds \(await t.done) nil \(await t.bad) answeredBeforeBody \(await t.split) nilAndAnsweredBeforeBody \(await t.badSplit)")
