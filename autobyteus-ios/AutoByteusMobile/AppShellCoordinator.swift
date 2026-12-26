import AutoByteusMobileCore
import UIKit

/// The app's routes (autobyteus-279, design `AppShellCoordinator`): start → connecting → a node's page; start → the demo;
/// `autobyteus://demo` → the demo; and, when the app becomes active, a kept share used once. The connect sequence is
/// Android's (`NodeConnectionFlow`); this class shows its screens, and what `VpnGuide` says after a WireGuard code or when
/// nothing answered (autobyteus-951).
@MainActor
final class AppShellCoordinator: NodeConnectionScreens {
    /// What a screen about a code or a failed attempt does again: `onReturn` after a return from another app; `lookAgain`,
    /// set only while the screen still looks for the computer, when the scanner over it has closed.
    private struct Repeat {
        let onReturn: () -> Void
        var lookAgain: (() -> Void)?
    }

    private let window: UIWindow
    private let savedNodeStore: SavedNodeStore
    private let pendingStore: PendingSharedInputStore
    private let validator = AppShellCoordinator.makeConnectionValidator()
    private let externalActions = ExternalActions()
    private lazy var flow: NodeConnectionFlow = {
        let flow = NodeConnectionFlow(entries: savedNodeStore, statusCheck: { [validator] entry in await validator.validate(entry: entry) })
        flow.screens = self
        return flow
    }()

    private weak var currentStart: StartViewController?
    private let addedNodes = AppShellCoordinator.makeAddedNodeOffer()
    private lazy var vpnGuide = VpnGuide(offer: addedNodes)
    private lazy var advice = ConnectionAdvice(
        retry: { [weak self] in self?.flow.retry() },
        scan: { [weak self] in if let root = self?.window.rootViewController { self?.presentScanner(from: root) } },
        openTailscale: { [weak self] in if let root = self?.window.rootViewController { self?.externalActions.openTailscale(from: root) } },
        getWireGuard: { [weak self] in self?.externalActions.getWireGuard() }
    )
    /// `nil` on every screen that has nothing to repeat.
    private var repeatable: Repeat?
    /// The scanner lies over a screen: nothing changes below it, and closing it without a code makes up for that.
    private var isScanning = false
    private var returnedWhileScanning = false
    private var wasInBackground = false

    init(window: UIWindow) {
        self.window = window
        // autobyteus-290 SM-9: the saved entries' stored keys follow the code before the store first reads them.
        SavedNodeEntryKeysMigration.run(appGroupIdentifier: SavedNodeStore.appGroupIdentifier)
        // autobyteus-279 SR-003: the shipped app's placeholder name becomes "no known name" (the entry's host).
        SavedNodeDisplayNamePlaceholderMigration.run(appGroupIdentifier: SavedNodeStore.appGroupIdentifier)
        self.savedNodeStore = SavedNodeStore(appGroupIdentifier: SavedNodeStore.appGroupIdentifier)
        self.pendingStore = PendingSharedInputStore(appGroupIdentifier: SavedNodeStore.appGroupIdentifier)
    }

    #if DEBUG
    /// The limit a simulator UI test sets with `AUTOBYTEUS_CONNECTION_TIMEOUT_SECONDS`, at most 120 s, because a CI
    /// simulator can be far slower than a phone. `nil` without one; invalid or non-positive values are ignored.
    nonisolated private static func uiTestTimeoutSeconds() -> TimeInterval? {
        guard let raw = ProcessInfo.processInfo.environment["AUTOBYTEUS_CONNECTION_TIMEOUT_SECONDS"],
              let seconds = TimeInterval(raw.trimmingCharacters(in: .whitespaces)),
              seconds.isFinite, seconds > 0 else { return nil }
        return min(seconds, 120)
    }
    #endif

    /// Release builds use the validator's default (5 s) unchanged. Debug builds, which the simulator UI tests run, take
    /// the UI test's limit, so a slow CI simulator does not fail the connection check.
    nonisolated private static func makeConnectionValidator() -> ConnectionValidator {
        #if DEBUG
        if let seconds = uiTestTimeoutSeconds() { return ConnectionValidator(timeoutSeconds: seconds) }
        #endif
        return ConnectionValidator()
    }

    /// The look for the added computer: asked at its fixed address on the VPN, for 3 s. Debug builds, which the simulator
    /// UI tests run, may name a stand-in with `AUTOBYTEUS_UI_TEST_VPN_NODE`: a simulator has the Mac's interfaces, so it
    /// can't have the VPN's address without changing the Mac's network. The stand-in is served by the same slow machine,
    /// so for it alone the look and its requests take the UI test's limit.
    private static func makeAddedNodeOffer() -> AddedNodeOffer {
        #if DEBUG
        if let origin = ProcessInfo.processInfo.environment["AUTOBYTEUS_UI_TEST_VPN_NODE"], !origin.isEmpty {
            let addresses: @Sendable () -> [String] = { ["10.94.0.2"] }
            guard let seconds = uiTestTimeoutSeconds() else {
                return AddedNodeOffer(source: AddedNodeFinder(addresses: addresses, origin: origin))
            }
            return AddedNodeOffer(
                source: AddedNodeFinder(addresses: addresses, origin: origin, timeoutSeconds: seconds),
                limit: { try? await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000)) })
        }
        #endif
        return AddedNodeOffer(source: AddedNodeFinder())
    }

    /// Opening the app opens the last used node (as Android, REQ-013); otherwise the start screen. The demo is never
    /// reopened: a cold launch after it starts here (REQ-006).
    func start() {
        if ProcessInfo.processInfo.environment["AUTOBYTEUS_RESET_SAVED_NODES"] == "1" {
            savedNodeStore.clear()
            pendingStore.clear()
        }
        #if DEBUG
        // UI tests: `AUTOBYTEUS_UI_TEST_SHARED_TEXT` is kept as if the share extension had kept it.
        if let shared = ProcessInfo.processInfo.environment["AUTOBYTEUS_UI_TEST_SHARED_TEXT"] {
            pendingStore.store(PendingSharedInput(rawText: shared, source: "ui-test"))
        }
        #endif
        if let saved = savedNodeStore.loadSelectedEntry() {
            flow.open(saved)
        } else {
            showStart()
        }
    }

    func didEnterBackground() {
        wasInBackground = true
    }

    /// Back from another app, such as WireGuard, where the VPN was just switched on (autobyteus-945). Not the launch,
    /// which also enters the foreground: the list it shows has looked already.
    func willEnterForeground() {
        guard wasInBackground else { return }
        wasInBackground = false
        if isScanning {
            returnedWhileScanning = true
        } else if let repeatable {
            repeatable.onReturn()
        } else if let list = shownList {
            lookForAddedNode(on: list)
        }
    }

    /// The share extension's kept text, used once when the app becomes active (REQ-007).
    func consumePendingShare() {
        guard let pending = pendingStore.consume() else { return }
        // After the screen that is appearing has appeared (at launch, the first screen), so it is replaced cleanly.
        DispatchQueue.main.async { [weak self] in self?.handleShared(pending.rawText) }
    }

    /// `autobyteus://demo` opens the demo (REQ-002, the Camera app's link); `autobyteus://…?input=` carries text to use.
    func handleIncomingURL(_ url: URL) {
        if DemoLink.matches(url.absoluteString) {
            openDemo()
            return
        }
        let components = URLComponents(url: url, resolvingAgainstBaseURL: false)
        let input = components?.queryItems?.first { $0.name == "input" || $0.name == "text" }?.value
        if let input { handleShared(input) }
    }

    /// Shared text, as Android's `connect(text, Shared)`: a pairing link connects, the demo link opens the demo, a
    /// WireGuard configuration is for the WireGuard app, other text opens Type an address with it. Each replaces what is
    /// open, so a share arriving in the demo leaves the demo.
    private func handleShared(_ text: String) {
        switch SharedTextAction.classify(text) {
        case .connect(let pairingLink): flow.connect(pairingLink, form: .shared)
        case .openDemo: openDemo()
        case .typeAddress, .wireGuardCode: flow.connect(text, form: .shared)
        case .nothing: break
        }
    }

    // MARK: The start screen

    private func showStart() {
        let start = makeStart(switchMode: false)
        setRoot(start)
        checkReachability(of: start)
        lookForAddedNode(on: start)
    }

    /// The Switch node list over the open page (the page's node sheet, bridge `showNodeList`): back returns to the page.
    private func showSwitchNodes(over shell: WebShellViewController) {
        let list = makeStart(switchMode: true, current: shell.entry)
        list.modalPresentationStyle = .fullScreen
        shell.present(list, animated: true)
        checkReachability(of: list)
        lookForAddedNode(on: list)
    }

    /// The node list on screen: the start screen, or Switch node over a page.
    private var shownList: StartViewController? {
        let root = window.rootViewController
        return root as? StartViewController ?? root?.presentedViewController as? StartViewController
    }

    private func lookForAddedNode(on list: StartViewController) {
        addedNodes.look { [weak list] state in list?.showAddedNode(state) }
    }

    /// The tap on the computer found on the VPN: its pairing link, then what a scanned code does.
    private func connectAddedNode(_ name: String) {
        showConnecting(nodeName: name)
        addedNodes.connect { [weak self] link in
            if let link { self?.flow.connect(link, form: .scan) } else { self?.showStart() }
        }
    }

    private func makeStart(switchMode: Bool, current: SavedNodeEntry? = nil, asked: Bool = false) -> StartViewController {
        weak var presented: StartViewController?
        let start = StartViewController(
            entries: savedNodeStore.loadEntries(),
            currentEntryID: current?.id,
            switchMode: switchMode,
            asked: asked,
            callbacks: StartViewController.Callbacks(
                onOpenNode: { [weak self] entry in
                    if switchMode, entry.id == current?.id { presented?.dismiss(animated: true); return }
                    self?.flow.open(entry)
                },
                onMore: { [weak self] entry in self?.presentRemove(entry, from: presented) },
                onScan: { [weak self] in if let presented { self?.presentScanner(from: presented) } },
                onTypeAddress: { [weak self] in if let presented { self?.presentTypeAddress(prefill: "", from: presented) } },
                onPasteLink: { [weak self] in self?.flow.connect(UIPasteboard.general.string ?? "", form: .paste) },
                onTryDemo: { [weak self] in self?.openDemo() },
                onBack: { presented?.dismiss(animated: true) },
                onConnectAdded: { [weak self] name in self?.connectAddedNode(name) },
                onYourNodes: { [weak self] in self?.showStart() }
            )
        )
        presented = start
        if !switchMode && !asked { currentStart = start }
        return start
    }

    private func checkReachability(of start: StartViewController) {
        for entry in savedNodeStore.loadEntries() {
            Task { [weak start, validator] in
                let result = await validator.validate(entry: entry)
                await MainActor.run {
                    if case .reachable = result { start?.setReachability(entryID: entry.id, .online) } else { start?.setReachability(entryID: entry.id, .notReachable) }
                }
            }
        }
    }

    private func presentRemove(_ entry: SavedNodeEntry, from presenter: UIViewController?) {
        presenter?.present(RemoveNodeSheet(entry: entry) { [weak self] in
            self?.savedNodeStore.removeEntry(id: entry.id)
            // Its videos leave the phone with it (autobyteus-574 D-7).
            DispatchQueue.global(qos: .utility).async { MediaRangeCache.shared.deleteNode(entry.id) }
            self?.showStart()
        }, animated: true)
    }

    private func presentTypeAddress(prefill: String, from presenter: UIViewController) {
        presenter.present(TypeAddressSheet(prefill: prefill) { [weak self] address, acknowledged in
            self?.flow.connectTyped(address, httpAcknowledged: acknowledged)
        }, animated: true)
    }

    // MARK: After a WireGuard code, or when nothing answered

    /// A WireGuard code was scanned, pasted or shared (DS-4).
    private func askGuideAboutWireGuardCode() {
        vpnGuide.afterWireGuardCode { [weak self] step in
            self?.showStep(
                step, nodeName: "",
                onReturn: { self?.askGuideAboutWireGuardCode() }, lookAgain: { self?.askGuideAboutWireGuardCode() })
        }
    }

    /// Nothing answered: the computer that has just added this phone, or what helps (DS-5).
    private func askGuide(about attempt: UnansweredAttempt) {
        vpnGuide.cantReach(attempt) { [weak self] step in
            self?.showStep(
                step, nodeName: attempt.nodeName,
                onReturn: { self?.flow.retry() }, lookAgain: { self?.askGuide(about: attempt) })
        }
    }

    /// `nodeName` names the node that did not answer; `lookAgain` counts only while the step is still the look.
    private func showStep(_ step: VpnStep, nodeName: String, onReturn: @escaping () -> Void, lookAgain: @escaping () -> Void) {
        let again = Repeat(onReturn: onReturn, lookAgain: step == .looking ? lookAgain : nil)
        switch step {
        case .useWireGuard: showMessage(advice.wireGuardCode(), repeatable: again)
        case .oneMoreCode: showMessage(advice.oneMoreCode(), repeatable: again)
        case .cantReach(let reason): showMessage(advice.cantReach(nodeName: nodeName, reason: reason), repeatable: again)
        case .looking: showAsked(.looking, repeatable: again)
        case .offer(let name): showAsked(.found(name), repeatable: again)
        }
    }

    private func showMessage(_ content: CantReachViewController.Content, repeatable: Repeat?) {
        setRoot(CantReachViewController(content: content, onBack: { [weak self] in self?.showStart() }), repeatable: repeatable)
    }

    /// The look for the computer on the VPN, or that computer, as the whole screen.
    private func showAsked(_ state: AddedNodeState, repeatable: Repeat) {
        let screen = makeStart(switchMode: false, asked: true)
        screen.showAddedNode(state)
        setRoot(screen, repeatable: repeatable)
    }

    // MARK: The demo (DS-001, DS-004)

    /// Try demo, the demo code or `autobyteus://demo`: the bundled demo, never saved as a computer.
    private func openDemo() {
        flow.cancel()
        flow.abandonPendingPairing()
        setRoot(DemoWebViewController(nodeCount: savedNodeStore.loadEntries().count) { [weak self] in
            // Leave demo: the first screen; the demo's web view and its storage go with it (REQ-006).
            self?.showStart()
        })
    }

    // MARK: The scanner

    /// The scanner lies over the screen. A running look ends; a code or the demo replaces the screen (`setRoot`).
    private func presentScanner(from presenter: UIViewController) {
        vpnGuide.screenChanged()
        isScanning = true
        let scanner = QRCodeScannerViewController(
            onQRCode: { [weak self] text in presenter.dismiss(animated: true) { self?.flow.connect(text, form: .scan) } },
            onDemo: { [weak self] in presenter.dismiss(animated: true) { self?.openDemo() } },
            onClose: { [weak self] in presenter.dismiss(animated: true) { self?.scannerClosedWithoutCode() } },
            onDiagnostic: { [weak self] diagnostic in
                presenter.dismiss(animated: true) { self?.showCameraProblem(diagnostic, from: presenter) }
            }
        )
        presenter.present(scanner, animated: true)
    }

    /// A list, or a screen that was still looking, looks again. A screen that shows its answer stays, unless the app came
    /// back from another app meanwhile: then what that return does happens now.
    private func scannerClosedWithoutCode() {
        isScanning = false
        let returned = returnedWhileScanning
        returnedWhileScanning = false
        if let repeatable {
            if let lookAgain = repeatable.lookAgain { lookAgain() } else if returned { repeatable.onReturn() }
        } else if let list = shownList {
            lookForAddedNode(on: list)
        }
    }

    /// The camera is not allowed or not available: the reason, and Settings when permission is what is missing. The scanner
    /// counts as closed when this message is.
    private func showCameraProblem(_ diagnostic: ConnectionDiagnostic, from presenter: UIViewController) {
        let alert = UIAlertController(title: diagnostic.title, message: diagnostic.message, preferredStyle: .alert)
        if diagnostic.kind == .cameraPermissionDenied {
            alert.addAction(UIAlertAction(title: "Open Settings", style: .default) { [weak self] _ in
                self?.scannerClosedWithoutCode()
                self?.externalActions.openSettings()
            })
        }
        alert.addAction(UIAlertAction(title: "OK", style: .cancel) { [weak self] _ in self?.scannerClosedWithoutCode() })
        presenter.present(alert, animated: true)
    }

    // MARK: NodeConnectionScreens

    func showConnecting(nodeName: String) {
        setRoot(ConnectingViewController(nodeName: nodeName) { [weak self] in
            self?.flow.cancel()
            self?.showStart()
        })
    }

    func showCantReach(nodeName: String, reason: CantReachReason) {
        let retry = reason.canRetry ? Repeat(onReturn: { [weak self] in self?.flow.retry() }) : nil
        showMessage(advice.cantReach(nodeName: nodeName, reason: reason), repeatable: retry)
    }

    func showUnanswered(_ attempt: UnansweredAttempt) {
        askGuide(about: attempt)
    }

    func showWireGuardCode() {
        askGuideAboutWireGuardCode()
    }

    func showTypeAddress(prefill: String) {
        showStart()
        if let start = currentStart { presentTypeAddress(prefill: prefill, from: start) }
    }

    func openPage(entry: SavedNodeEntry, url: String, pairing: Bool) {
        weak var shellRef: WebShellViewController?
        let shell = WebShellViewController(
            entry: entry,
            initialURL: url,
            onEditNode: { [weak self] in
                self?.flow.abandonPendingPairing()
                self?.showStart()
            },
            onOpenExternal: { [weak self] url, presenter in self?.externalActions.openExternal(url, from: presenter) },
            bridgeActions: WebShellViewController.BridgeActions(
                nodeCount: { [weak self] in self?.savedNodeStore.loadEntries().count ?? 0 },
                onPaired: { [weak self] nodeName in self?.flow.onPaired(pageNodeName: nodeName) },
                onShowNodeList: { [weak self] in if let shellRef { self?.showSwitchNodes(over: shellRef) } },
                onStartScan: { [weak self] in if let shellRef { self?.presentScanner(from: shellRef) } }
            )
        )
        shellRef = shell
        setRoot(shell)
    }

    /// Another screen takes over: a running look ends, unless the look itself shows this screen (`VpnGuide`), and a
    /// scanner or sheet over the old screen goes with it.
    private func setRoot(_ controller: UIViewController, repeatable: Repeat? = nil) {
        vpnGuide.screenChanged()
        self.repeatable = repeatable
        isScanning = false
        returnedWhileScanning = false
        window.rootViewController?.presentedViewController?.dismiss(animated: false)
        window.rootViewController = controller
    }
}
