package org.autobyteus.mobile

import android.app.Activity
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.View
import android.widget.Toast
import org.autobyteus.mobile.connection.AddedNodeFinder
import org.autobyteus.mobile.connection.CantReachReason
import org.autobyteus.mobile.connection.ConnectionDiagnostic
import org.autobyteus.mobile.connection.ConnectionValidator
import org.autobyteus.mobile.connection.SavedNodeEntry
import org.autobyteus.mobile.connection.SavedNodeStore
import org.autobyteus.mobile.datamigrations.SavedNodeEntryKeysMigration
import org.autobyteus.mobile.shell.AddedNodeOffer
import org.autobyteus.mobile.shell.AndroidExternalActions
import org.autobyteus.mobile.shell.AddedNodeState
import org.autobyteus.mobile.shell.ConnectionInputResolver
import org.autobyteus.mobile.shell.EntryForm
import org.autobyteus.mobile.shell.NodeConnectionFlow
import org.autobyteus.mobile.shell.NodeReachability
import org.autobyteus.mobile.shell.OpenPageState
import org.autobyteus.mobile.shell.OpenPageRestore
import org.autobyteus.mobile.shell.QrScanCoordinator
import org.autobyteus.mobile.shell.UnansweredAttempt
import org.autobyteus.mobile.shell.VpnGuide
import org.autobyteus.mobile.shell.VpnStep
import org.autobyteus.mobile.ui.DesktopFullScreenController
import org.autobyteus.mobile.ui.DesktopFullScreenRequest
import org.autobyteus.mobile.ui.ShellUi
import org.autobyteus.mobile.ui.WebShellScreen
import org.autobyteus.mobile.ui.connect.CantReachScreen
import org.autobyteus.mobile.ui.connect.ConnectingScreen
import org.autobyteus.mobile.ui.connect.ConnectionAdvice
import org.autobyteus.mobile.ui.connect.ScanScreen
import org.autobyteus.mobile.ui.sheets.RemoveNodeSheet
import org.autobyteus.mobile.ui.sheets.TypeAddressSheet
import org.autobyteus.mobile.ui.start.StartScreen
import org.autobyteus.mobile.media.NativeMediaPlayback
import org.autobyteus.mobile.media.MediaCache
import org.autobyteus.mobile.media.MediaPlayerActivity
import org.autobyteus.mobile.web.AutoByteusWebView
import org.autobyteus.mobile.web.DownloadsSaver
import org.autobyteus.mobile.voice.DeviceMicrophoneInput
import org.autobyteus.mobile.voice.VoiceRecorder
import org.autobyteus.mobile.voice.VoiceRecordingCoordinator
import org.autobyteus.mobile.web.ShellBridge
import org.autobyteus.mobile.web.ShellBridgeAction
import org.autobyteus.mobile.web.WebFileChooserCoordinator
import org.autobyteus.mobile.web.WebMediaFullScreen
import java.util.concurrent.Executor
import java.util.concurrent.Executors

/**
 * The app's screens: the node list, the scanner, connecting and can't-reach, what follows a WireGuard code, and the
 * open node's page.
 */
class MainActivity : Activity(), NodeConnectionFlow.Screens {
    /** [WireGuard]: the screen about a WireGuard code; [Asked]: the look for the computer on the VPN, or its offer. */
    private enum class Screen { Start, SwitchList, Scan, Connecting, CantReach, WireGuard, Asked, Web }

    private lateinit var savedNodeStore: SavedNodeStore
    private lateinit var flow: NodeConnectionFlow
    private lateinit var reachability: NodeReachability
    private lateinit var addedNodes: AddedNodeOffer
    private lateinit var vpnGuide: VpnGuide
    private lateinit var advice: ConnectionAdvice
    /** What a return from another app does on a screen that says why something does not work yet. */
    private var askAgain: (() -> Unit)? = null
    private lateinit var externalActions: AndroidExternalActions
    private var foreground = false
    private val voice by lazy {
        VoiceRecordingCoordinator(this, makeRecorder = { VoiceRecorder(DeviceMicrophoneInput()) }) {
            foreground && currentWebHost != null && screen == Screen.Web && pageState.overlay == null
        }
    }
    private lateinit var qrScanCoordinator: QrScanCoordinator
    private lateinit var fileChooserCoordinator: WebFileChooserCoordinator
    /** Saves the page's PDFs and images to Downloads (autobyteus-472). */
    private lateinit var downloadsSaver: DownloadsSaver
    private lateinit var ui: ShellUi
    private lateinit var startScreen: StartScreen
    private lateinit var scanScreen: ScanScreen
    private lateinit var webShellScreen: WebShellScreen
    /** The open document's desktop full-screen request over 432's controller (D-2 with DEC-011). */
    private lateinit var fullScreenRequest: DesktopFullScreenRequest
    private lateinit var fullScreenController: DesktopFullScreenController
    /** An in-page player's full screen (autobyteus-574 D-6), over the same controller. */
    private lateinit var mediaFullScreen: WebMediaFullScreen
    private val checks = Executors.newFixedThreadPool(4)
    /** Its own threads: a look must not wait behind the saved nodes' checks. */
    private val lookups = Executors.newCachedThreadPool()
    private val mainThread = Executor { runOnUiThread(it) }

    private var screen = Screen.Start
    /** Where the scanner and the can't-reach screen's back arrow return to. */
    private var listScreen = Screen.Start
    private var currentWebHost: AutoByteusWebView? = null
    /** The open page's overlay and first showing; only the node's page reporting itself ready shows it (DS-006). */
    private val pageState = OpenPageState()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        fullScreenController = DesktopFullScreenController.forActivity(this)
        fullScreenRequest = DesktopFullScreenRequest(fullScreenController)
        mediaFullScreen = WebMediaFullScreen(this, fullScreenController)
        // autobyteus-290 SM-10: the saved entries' stored keys follow the code before the store first reads them.
        SavedNodeEntryKeysMigration.run(this)
        savedNodeStore = SavedNodeStore(this)
        val validator = ConnectionValidator()
        flow = NodeConnectionFlow(savedNodeStore, validator, ConnectionInputResolver(), checks, mainThread, this)
        reachability = NodeReachability(validator, checks, mainThread)
        val timer = Handler(Looper.getMainLooper())
        addedNodes = AddedNodeOffer(AddedNodeFinder(), lookups, mainThread) { delay, action -> timer.postDelayed(action, delay) }
        externalActions = AndroidExternalActions(this)
        vpnGuide = VpnGuide(addedNodes)
        advice = ConnectionAdvice(externalActions, retry = { flow.retry() }, scan = { qrScanCoordinator.startQrScan() })
        ui = ShellUi(this)
        startScreen = StartScreen(ui)
        scanScreen = ScanScreen(ui)
        webShellScreen = WebShellScreen(this) { fullScreenController.isOn }
        qrScanCoordinator = QrScanCoordinator(
            activity = this,
            onOpenScanner = ::showScanner,
            onPermissionDenied = {
                Toast.makeText(this, "AutoByteus needs the camera to scan the code. You can paste the link instead.", Toast.LENGTH_LONG).show()
            },
        )
        fileChooserCoordinator = WebFileChooserCoordinator(this) { diagnostic -> showWebDiagnostic(diagnostic) }
        downloadsSaver = DownloadsSaver(this).also { it.restoreState(savedInstanceState) }

        // A recreated activity already handled the share that started it (autobyteus-426 REQ-003, CRR-003 F-API-002).
        val sharedText = OpenPageRestore.sharedTextToHandle(extractSharedText(intent), recreated = savedInstanceState != null)
        // After Android ended the process in the background, the page that was open (autobyteus-426 REQ-003).
        val restored = OpenPageRestore.read(savedInstanceState, savedNodeStore.loadEntries())
        val lastUsed = savedNodeStore.loadSelectedEntry()
        when {
            sharedText != null -> flow.connect(sharedText, EntryForm.Shared)
            restored != null -> flow.open(restored.entry, restored.url)
            // Opening the app still opens the last used node (REQ-012).
            lastUsed != null -> flow.open(lastUsed)
            else -> showStart()
        }
    }

    /** Only a saved node's page is kept; a pairing page that has not paired yet is not. */
    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        downloadsSaver.saveState(outState)
        val webHost = currentWebHost ?: return
        val url = webHost.webView.url ?: return
        if (screen == Screen.Web && isPageSaved()) OpenPageRestore.save(outState, webHost.entry.id, url)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        extractSharedText(intent)?.takeIf { it.isNotBlank() }?.let { flow.connect(it, EntryForm.Shared) }
    }

    override fun onResume() {
        super.onResume()
        if (screen == Screen.Scan) scanScreen.resume()
    }

    /** Back from another app, such as WireGuard, where the VPN was just switched on (autobyteus-945). */
    override fun onRestart() {
        super.onRestart()
        when {
            isListShown() -> lookForAddedNode()
            screen == Screen.CantReach || screen == Screen.WireGuard || screen == Screen.Asked -> askAgain?.invoke()
        }
    }

    override fun onStart() {
        super.onStart()
        foreground = true
    }

    override fun onStop() {
        foreground = false
        voice.cancel(reason = "BACKGROUND")
        super.onStop()
    }

    override fun onPause() {
        if (screen == Screen.Scan) scanScreen.pause()
        super.onPause()
    }

    @Deprecated("Framework activity-result callback keeps the dependency-light Android shell compatible.")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (downloadsSaver.handleActivityResult(requestCode, resultCode, data)) return
        fileChooserCoordinator.handleActivityResult(requestCode, resultCode, data)
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        voice.permissionResult(requestCode, grantResults)
        qrScanCoordinator.handleRequestPermissionsResult(requestCode, permissions, grantResults)
    }

    /** System Back walks sheet → list → page, and from a page back through its history. */
    @Suppress("OVERRIDE_DEPRECATION", "DEPRECATION")
    override fun onBackPressed() {
        when (screen) {
            Screen.Start -> if (startScreen.hasSheet()) startScreen.showSheet(null) else super.onBackPressed()
            Screen.SwitchList -> if (startScreen.hasSheet()) startScreen.showSheet(null) else showPage()
            Screen.Scan -> closeScanner()
            Screen.Connecting -> cancelConnecting()
            Screen.CantReach, Screen.WireGuard, Screen.Asked -> showList()
            Screen.Web -> {
                val webHost = currentWebHost
                when {
                    mediaFullScreen.isShowing -> mediaFullScreen.hide()
                    webHost?.canGoBack() == true -> webHost.goBack()
                    else -> leavePage()
                }
            }
        }
    }

    override fun onDestroy() {
        reachability.cancel()
        addedNodes.cancel()
        scanScreen.close()
        destroyWebHost()
        downloadsSaver.close()
        checks.shutdownNow()
        lookups.shutdownNow()
        super.onDestroy()
    }

    // NodeConnectionFlow.Screens

    override fun showConnecting(nodeName: String) {
        leaveCurrentScreen(Screen.Connecting)
        showScreen(ConnectingScreen(ui).connecting(nodeName, ::cancelConnecting))
    }

    override fun showCantReach(nodeName: String, reason: CantReachReason) {
        askAgain = if (reason.canRetry) ({ flow.retry() }) else null
        showMessage(Screen.CantReach, advice.cantReach(nodeName, reason))
    }

    override fun showUnanswered(attempt: UnansweredAttempt) {
        askAgain = { flow.retry() }
        vpnGuide.cantReach(attempt) { showVpnStep(it, attempt.nodeName) }
    }

    override fun showWireGuardCode() {
        val ask = { vpnGuide.afterWireGuardCode { showVpnStep(it, nodeName = "") } }
        askAgain = ask
        ask()
    }

    override fun showTypeAddress(prefill: String) {
        showStart()
        openTypeAddressSheet(prefill)
    }

    override fun openPage(entry: SavedNodeEntry, url: String, pairing: Boolean) {
        if (!ShellBridge.isSupported()) {
            showUpdateWebView()
            return
        }
        destroyWebHost()
        pageState.open(entry.id)
        if (!pairing) showScreen(ConnectingScreen(ui).connected(entry.shownName))
        val webHost = AutoByteusWebView(
            context = this,
            entry = entry,
            fileChooserCoordinator = fileChooserCoordinator,
            mediaFullScreen = mediaFullScreen,
            shellBridge = ShellBridge(entry, bridgeActions),
            // A new document ends the old one's full screen and its request (432 D-2); it decides nothing about
            // visibility: only the page's pageReady shows the page (DS-006).
            onPageStarted = { voice.cancel(); fullScreenRequest.clear() },
            onDiagnostic = { diagnostic -> showWebDiagnostic(diagnostic) },
            onOpenedOutside = { Toast.makeText(this, "Opening outside AutoByteus", Toast.LENGTH_SHORT).show() },
        )
        currentWebHost = webHost
        webHost.create(url)
    }

    // Screens

    private val bridgeActions = object : ShellBridge.Actions {
        override fun nodeCount(): Int = savedNodeStore.loadEntries().size
        override fun deviceName(): String = Build.MODEL.orEmpty()
        /** Only the node's own page can say this; WebView's error page has no bridge (DS-006). */
        override fun onPageReady(entryId: String) {
            if (pageState.onPageReady(entryId, onWebScreen = screen == Screen.Web)) showPage()
        }
        override fun onPaired(nodeName: String) = flow.onPaired(nodeName)
        override fun onShowNodeList() = showSwitchListOrStart()
        override fun onStartScan() {
            flow.abandonPendingPairing()
            listScreen = Screen.Start
            qrScanCoordinator.startQrScan()
        }
        override fun onDesktopFullScreen(on: Boolean) =
            fullScreenRequest.onRequest(on, plainPageOnScreen = screen == Screen.Web && pageState.overlay == null)
        override fun onStartRecording(id: String, reply: (String) -> Unit) = voice.start(id, reply)
        override fun onStopRecording(id: String) = voice.stop(id)
        override fun onCancelRecording(id: String) = voice.cancel(id)
        override fun onSaveFile(file: ShellBridgeAction.SaveFile) = downloadsSaver.save(file)
        /**
         * The page's video or audio file, in the app's player (autobyteus-574 D-3, D-5; autobyteus-642 D-2): the
         * credential goes to the player through memory only; the Intent carries a token.
         */
        override fun onPlayMedia(entryId: String, media: ShellBridgeAction.PlayMedia) {
            val entry = currentWebHost?.entry?.takeIf { it.id == entryId } ?: return
            voice.cancel(reason = "INTERRUPTED")
            val token = NativeMediaPlayback.put(NativeMediaPlayback.Request(
                nodeId = entry.id, nodeOrigin = entry.origin, url = media.url, title = media.title, credential = media.credential,
            ))
            startActivity(MediaPlayerActivity.intent(this@MainActivity, token, media.kind))
        }
    }

    /** [nodeName]: the node that did not answer, for the steps that name it. */
    private fun showVpnStep(step: VpnStep, nodeName: String) {
        when (step) {
            VpnStep.UseWireGuard -> showMessage(Screen.WireGuard, advice.wireGuardCode())
            VpnStep.OneMoreCode -> showMessage(Screen.WireGuard, advice.oneMoreCode())
            is VpnStep.CantReach -> showMessage(Screen.CantReach, advice.cantReach(nodeName, step.reason))
            VpnStep.Looking -> showAsked(AddedNodeState.Looking)
            is VpnStep.Offer -> showAsked(AddedNodeState.Found(step.name))
        }
    }

    private fun showMessage(next: Screen, content: CantReachScreen.Content) {
        leaveCurrentScreen(next)
        showScreen(CantReachScreen(ui).render(content, ::showList))
    }

    private fun showAsked(state: AddedNodeState) {
        leaveCurrentScreen(Screen.Asked)
        showScreen(startScreen.renderAsked(
            state = state,
            onScan = { qrScanCoordinator.startQrScan() },
            onConnect = ::connectAddedNode,
            onYourNodes = if (savedNodeStore.loadEntries().isEmpty()) null else ::showList,
        ))
    }

    private fun showStart() = renderList(Screen.Start)

    private fun showList() = renderList(listScreen)

    /** From inside a page: the app's node list with this node marked (DS-006); a page that never paired has none. */
    private fun showSwitchListOrStart() {
        flow.abandonPendingPairing()
        val openEntryId = currentWebHost?.entry?.id
        if (openEntryId != null && savedNodeStore.loadEntries().any { it.id == openEntryId }) {
            renderList(Screen.SwitchList)
        } else {
            closePage()
            showStart()
        }
    }

    private fun renderList(mode: Screen) {
        leaveCurrentScreen(mode)
        listScreen = mode
        val entries = savedNodeStore.loadEntries()
        val switchMode = mode == Screen.SwitchList
        showScreen(startScreen.render(
            entries = entries,
            currentEntryId = currentWebHost?.entry?.id,
            switchMode = switchMode,
            callbacks = StartScreen.Callbacks(
                onOpenNode = { entry -> if (switchMode && entry.id == currentWebHost?.entry?.id) showPage() else flow.open(entry) },
                onMore = ::openRemoveSheet,
                onScan = { qrScanCoordinator.startQrScan() },
                onTypeAddress = { openTypeAddressSheet("") },
                onPasteLink = ::pasteLink,
                onBack = ::showPage,
                onConnectAdded = ::connectAddedNode,
            ),
        ))
        reachability.start(entries, startScreen::setReachability)
        lookForAddedNode()
    }

    private fun isListShown(): Boolean = screen == Screen.Start || screen == Screen.SwitchList

    private fun lookForAddedNode() = addedNodes.look(startScreen::showAddedNode)

    /** The tap on the computer found on the VPN: its pairing link, then what a scanned code does. */
    private fun connectAddedNode(name: String) {
        showConnecting(name)
        addedNodes.connect { link -> if (link == null) showList() else flow.connect(link, EntryForm.Scan) }
    }

    private fun openTypeAddressSheet(prefill: String) {
        startScreen.showSheet(TypeAddressSheet.build(ui, prefill, onConnect = { address, acknowledged ->
            startScreen.showSheet(null)
            flow.connectTyped(address, acknowledged)
        }, onClose = { startScreen.showSheet(null) }))
    }

    private fun openRemoveSheet(entry: SavedNodeEntry) {
        startScreen.showSheet(RemoveNodeSheet.build(ui, entry, onRemove = {
            savedNodeStore.removeEntry(entry.id)
            // Its cached videos and audio leave the phone with it (autobyteus-574 D-7).
            MediaCache.deleteNode(this, entry.id)
            if (currentWebHost?.entry?.id == entry.id) {
                closePage()
                showStart()
            } else {
                showList()
            }
        }, onClose = { startScreen.showSheet(null) }))
    }

    private fun pasteLink() {
        val clipboard = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        val pasted = clipboard.primaryClip?.getItemAt(0)?.coerceToText(this)?.toString().orEmpty()
        flow.connect(pasted, EntryForm.Paste)
    }

    private fun showScanner() {
        // From a list the back arrow returns there; from a message about a scanned or tried code, to the list before it.
        val keepsList = screen == Screen.Scan || screen == Screen.CantReach || screen == Screen.WireGuard || screen == Screen.Asked
        if (!keepsList) listScreen = if (screen == Screen.SwitchList) Screen.SwitchList else Screen.Start
        leaveCurrentScreen(Screen.Scan)
        showScreen(scanScreen.render(
            onCode = { text ->
                scanScreen.close()
                flow.connect(text, EntryForm.Scan)
            },
            onClose = ::closeScanner,
        ))
        scanScreen.resume()
    }

    private fun closeScanner() {
        scanScreen.close()
        if (listScreen == Screen.SwitchList && currentWebHost != null) renderList(Screen.SwitchList) else showStart()
    }

    private fun cancelConnecting() {
        flow.cancel()
        if (currentWebHost != null && screen == Screen.Connecting && !isPageSaved()) closePage()
        showList()
    }

    /**
     * The page, under its overlay while one is set (a return from Switch node keeps it). With an overlay it is not the
     * plain page: it goes through showScreen, which ends full screen. The plain page is the one screen that may have
     * desktop full screen on (432 D-2), applying the document's request (DEC-011).
     */
    private fun showPage() {
        val webHost = currentWebHost ?: return showStart()
        leaveCurrentScreen(Screen.Web)
        val overlay = pageState.overlay
        val root = webShellScreen.render(webView = webHost.webView, diagnostic = overlay, callbacks = webCallbacks(webHost.entry))
        if (overlay != null) {
            showScreen(root)
        } else {
            setContentView(root)
            fullScreenRequest.plainPageShown()
        }
    }

    /** Back from a page with no history: the node list. */
    private fun leavePage() {
        flow.abandonPendingPairing()
        closePage()
        showStart()
    }

    private fun closePage() {
        destroyWebHost()
        currentWebHost = null
        pageState.close()
    }

    private fun isPageSaved(): Boolean = currentWebHost?.entry?.id?.let { id -> savedNodeStore.loadEntries().any { it.id == id } } == true

    private fun showWebDiagnostic(diagnostic: ConnectionDiagnostic) {
        if (currentWebHost == null) return
        pageState.onDiagnostic(diagnostic)
        showPage()
    }

    private fun webCallbacks(entry: SavedNodeEntry): WebShellScreen.Callbacks = WebShellScreen.Callbacks(
        onEditNode = ::leavePage,
        // A pairing link's page that has not paired loads its link again, so the code is used (autobyteus-435 REQ-008).
        onRetry = { currentWebHost?.loadTrusted(flow.retryUrlFor(entry)) ?: flow.open(entry) },
        onOpenInBrowser = { externalActions.openExternal(entry.mobileUrl) },
    )

    /** The phone's WebView is too old for the bridge (no WEB_MESSAGE_LISTENER): ask for an update instead of a page. */
    private fun showUpdateWebView() {
        askAgain = null
        leaveCurrentScreen(Screen.CantReach)
        val content = CantReachScreen.Content(
            title = "Update Android System WebView",
            body = "AutoByteus needs a newer Android System WebView to open your nodes. Update it, then try again.",
            primary = CantReachScreen.Action("Open Google Play") {
                externalActions.openExternal("market://details?id=com.google.android.webview")
            },
        )
        showScreen(CantReachScreen(ui).render(content, ::showStart))
    }

    /**
     * Desktop full screen belongs to the plain open page (autobyteus-432 D-2): it ends whenever the activity shows
     * anything else (the page under an overlay included), and the document's request ends whenever the page's host is
     * destroyed or a new document starts loading (`onPageStarted`), so a page that wants it asks again.
     */
    private fun showScreen(view: View) {
        voice.cancel(reason = "BACKGROUND")
        fullScreenRequest.otherScreenShown()
        setContentView(view)
    }

    private fun destroyWebHost() {
        voice.cancel()
        fullScreenRequest.clear()
        currentWebHost?.destroy()
    }

    /** The one place a screen is left: whatever ran for it ends here (design DS-4, DS-5). */
    private fun leaveCurrentScreen(next: Screen) {
        if (isListShown()) reachability.cancel()
        vpnGuide.screenChanged()
        if (screen == Screen.Scan && next != Screen.Scan) scanScreen.close()
        screen = next
    }

    private fun extractSharedText(intent: Intent?): String? {
        if (intent?.action != Intent.ACTION_SEND || intent.type != "text/plain") {
            return null
        }
        return intent.getStringExtra(Intent.EXTRA_TEXT)
    }
}
