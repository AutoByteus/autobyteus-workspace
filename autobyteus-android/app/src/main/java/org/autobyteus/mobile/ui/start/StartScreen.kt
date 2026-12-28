package org.autobyteus.mobile.ui.start

import android.view.Gravity
import android.view.View
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import org.autobyteus.mobile.R
import org.autobyteus.mobile.connection.ConnectionWay
import org.autobyteus.mobile.connection.SavedNodeEntry
import org.autobyteus.mobile.shell.AddedNodeState
import org.autobyteus.mobile.shell.NodeReachabilityState
import org.autobyteus.mobile.ui.ShellColors
import org.autobyteus.mobile.ui.ShellUi
import org.autobyteus.mobile.ui.SystemBarInsets
import org.autobyteus.mobile.ui.match
import org.autobyteus.mobile.ui.withEndMargin
import org.autobyteus.mobile.ui.withStartMargin
import org.autobyteus.mobile.ui.withTopMargin
import org.autobyteus.mobile.ui.wrap

/**
 * The app's start screen (VIS-018…021, 034) and, with a back arrow and the current node marked, the Switch node list
 * (VIS-028): the saved nodes with their state, "Other ways to connect", and the bottom Scan button. While the phone is
 * on a VPN, the computer that has just added it is offered above all that (autobyteus-945). After a WireGuard code, or
 * when a node did not answer, the look and the offer take the whole screen ([renderAsked], autobyteus-951).
 */
class StartScreen(private val ui: ShellUi) {
    data class Callbacks(
        val onOpenNode: (SavedNodeEntry) -> Unit,
        val onMore: (SavedNodeEntry) -> Unit,
        val onScan: () -> Unit,
        val onTypeAddress: () -> Unit,
        val onPasteLink: () -> Unit,
        /** Switch node mode only: back to the open page. */
        val onBack: () -> Unit,
        /** The computer offered on the VPN, under the name it was offered with. */
        val onConnectAdded: (name: String) -> Unit,
    )

    private val rows = mutableMapOf<String, NodeRow>()
    private var otherWaysOpen = false
    private var root: FrameLayout? = null
    private var renderOffer: (AddedNodeState) -> Unit = {}

    fun render(entries: List<SavedNodeEntry>, currentEntryId: String?, switchMode: Boolean, callbacks: Callbacks): FrameLayout {
        rows.clear()
        val frame = FrameLayout(ui.context).apply { setBackgroundColor(ShellColors.white) }
        val column = ui.vertical()
        column.addView(header(switchMode, callbacks.onBack), LinearLayout.LayoutParams(match(), ui.dp(56)))
        column.addView(ui.divider())

        val list = ui.vertical()
        // What is above the saved nodes: the first-launch text, or the computer offered on the VPN.
        val top = ui.vertical().apply { accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE }
        list.addView(top)
        var nodesTitle: View? = null
        val sameName = entries.groupingBy { it.shownName }.eachCount()
        if (entries.isNotEmpty()) {
            nodesTitle = sectionTitle("YOUR NODES")
            list.addView(nodesTitle)
            entries.forEach { entry ->
                val way = if (sameName.getValue(entry.shownName) > 1) ConnectionWay.of(entry.host) else null
                val row = NodeRow(ui, entry, entry.id == currentEntryId && switchMode, way, { callbacks.onOpenNode(entry) }, { callbacks.onMore(entry) })
                rows[entry.id] = row
                list.addView(row.view, LinearLayout.LayoutParams(match(), wrap()))
                list.addView(ui.divider())
            }
        }
        list.addView(otherWays(callbacks, topMarginDp = if (entries.isEmpty()) 40 else 0))
        column.addView(ScrollView(ui.context).apply { addView(list) }, LinearLayout.LayoutParams(match(), 0, 1f))

        column.addView(ui.divider())
        val footer = ui.vertical().apply { setPadding(ui.dp(16), ui.dp(12), ui.dp(16), ui.dp(16)) }
        column.addView(footer)

        renderOffer = { state ->
            val found = state as? AddedNodeState.Found
            top.removeAllViews()
            footer.removeAllViews()
            if (entries.isEmpty()) {
                top.addView(firstLaunch(state))
            } else if (found != null) {
                top.addView(sectionTitle("FOUND ON YOUR VPN"))
                top.addView(foundRow(found.name) { callbacks.onConnectAdded(found.name) })
                top.addView(ui.divider())
            }
            // The Switch node list names its nodes only when something else stands above them.
            nodesTitle?.visibility = if (!switchMode || found != null) View.VISIBLE else View.GONE
            if (entries.isEmpty() && found != null) {
                offerButtons(footer, found.name, callbacks.onConnectAdded, callbacks.onScan)
            } else {
                footer.addView(scanButton(callbacks.onScan), LinearLayout.LayoutParams(match(), ui.dp(56)))
            }
        }
        renderOffer(AddedNodeState.None)

        frame.addView(column, FrameLayout.LayoutParams(match(), match()))
        SystemBarInsets.pad(frame)
        root = frame
        return frame
    }

    /**
     * The look for the computer on the VPN, or that computer, as the whole screen (VIS-062, VIS-067). [onYourNodes] is
     * given when there are saved nodes to go to.
     */
    fun renderAsked(state: AddedNodeState, onScan: () -> Unit, onConnect: (name: String) -> Unit, onYourNodes: (() -> Unit)?): FrameLayout {
        rows.clear()
        val frame = FrameLayout(ui.context).apply { setBackgroundColor(ShellColors.white) }
        val column = ui.vertical()
        column.addView(header(switchMode = false, onBack = {}), LinearLayout.LayoutParams(match(), ui.dp(56)))
        column.addView(ui.divider())
        val top = ui.vertical().apply { accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE }
        top.addView(firstLaunch(state))
        column.addView(ScrollView(ui.context).apply { addView(top) }, LinearLayout.LayoutParams(match(), 0, 1f))
        column.addView(ui.divider())
        val footer = ui.vertical().apply { setPadding(ui.dp(16), ui.dp(12), ui.dp(16), ui.dp(16)) }
        val found = state as? AddedNodeState.Found
        if (found == null) {
            footer.addView(scanButton(onScan), LinearLayout.LayoutParams(match(), ui.dp(56)))
        } else {
            offerButtons(footer, found.name, onConnect, onScan)
            if (onYourNodes != null) {
                footer.addView(ui.textButton("Your nodes", 17f, ShellColors.slate600, onYourNodes), LinearLayout.LayoutParams(match(), ui.dp(48)))
            }
        }
        column.addView(footer)
        frame.addView(column, FrameLayout.LayoutParams(match(), match()))
        SystemBarInsets.pad(frame)
        root = frame
        return frame
    }

    fun setReachability(entryId: String, state: NodeReachabilityState) {
        rows[entryId]?.setState(state)
    }

    /** Changes only what the VPN decides, so an open sheet and its typed text stay. */
    fun showAddedNode(state: AddedNodeState) = renderOffer(state)

    /** Puts a sheet over the screen; `null` closes the open one. */
    fun showSheet(sheet: View?) {
        val frame = root ?: return
        while (frame.childCount > 1) frame.removeViewAt(frame.childCount - 1)
        if (sheet != null) frame.addView(sheet, FrameLayout.LayoutParams(match(), match()))
    }

    fun hasSheet(): Boolean = (root?.childCount ?: 0) > 1

    private fun scanButton(onScan: () -> Unit): LinearLayout =
        ui.primaryButton("Scan", iconRes = R.drawable.ic_qr_code) { onScan() }

    /** "Connect to <name>" and "Scan a code instead", under a computer that offers itself. */
    private fun offerButtons(footer: LinearLayout, name: String, onConnect: (String) -> Unit, onScan: () -> Unit) {
        footer.addView(ui.primaryButton("Connect to $name") { onConnect(name) }, LinearLayout.LayoutParams(match(), wrap()))
        footer.addView(ui.textButton("Scan a code instead", 17f) { onScan() },
            LinearLayout.LayoutParams(match(), ui.dp(48)).withTopMargin(ui.dp(8)))
    }

    private fun header(switchMode: Boolean, onBack: () -> Unit): LinearLayout = ui.horizontal().apply {
        setPadding(ui.dp(8), 0, ui.dp(16), 0)
        if (switchMode) {
            addView(ui.iconButton(R.drawable.ic_arrow_left, "Back", ShellColors.slate700) { onBack() })
            addView(ui.text("Switch node", 18f, ShellColors.slate900, bold = true), LinearLayout.LayoutParams(wrap(), wrap()).withStartMargin(ui.dp(4)))
        } else {
            addView(ImageView(ui.context).apply {
                setImageResource(R.drawable.ic_autobyteus_mark)
                importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
            }, LinearLayout.LayoutParams(ui.dp(28), ui.dp(28)).withStartMargin(ui.dp(8)))
            addView(ui.text("AutoByteus", 18f, ShellColors.slate900, bold = true), LinearLayout.LayoutParams(wrap(), wrap()).withStartMargin(ui.dp(10)))
        }
    }

    /** The centred block of a phone without saved nodes: what to do, the look on the VPN, or the computer found there. */
    private fun firstLaunch(state: AddedNodeState): LinearLayout = ui.vertical().apply {
        gravity = Gravity.CENTER_HORIZONTAL
        setPadding(ui.dp(32), ui.dp(80), ui.dp(32), 0)
        val badge = FrameLayout(ui.context).apply { background = ui.rounded(ShellColors.blue50, 16f) }
        val (mark, title, body) = when (state) {
            // DEC-024: the desktop button is "Show QR code" on the Phone Setup page.
            AddedNodeState.NotOnVpn, AddedNodeState.None -> Triple(ui.icon(R.drawable.ic_qr_code, 36, ShellColors.blue600),
                "Scan the QR code on your computer", "On your computer, open Nodes › Phone Setup and press Show QR code.")
            AddedNodeState.Looking -> Triple(ui.spinner(32), "Looking for your computer on the VPN…", null)
            is AddedNodeState.Found -> Triple(ui.icon(R.drawable.ic_computer_desktop, 36, ShellColors.blue600), "${state.name} is on your VPN",
                "Connect only if this is your computer.")
        }
        badge.addView(mark, FrameLayout.LayoutParams(mark.layoutParams.width, mark.layoutParams.height, Gravity.CENTER))
        addView(badge, LinearLayout.LayoutParams(ui.dp(72), ui.dp(72)))
        addView(ui.text(title, 22f, ShellColors.slate900, bold = true).apply { gravity = Gravity.CENTER },
            LinearLayout.LayoutParams(wrap(), wrap()).withTopMargin(ui.dp(24)))
        if (body != null) {
            addView(ui.text(body, 15f, ShellColors.slate500).apply {
                gravity = Gravity.CENTER
                setLineSpacing(0f, 1.2f)
            }, LinearLayout.LayoutParams(wrap(), wrap()).withTopMargin(ui.dp(8)))
        }
    }

    private fun sectionTitle(value: String): TextView = ui.text(value, 12f, ShellColors.slate500, bold = true).apply {
        letterSpacing = 0.05f
        setPadding(ui.dp(16), ui.dp(20), ui.dp(16), ui.dp(4))
    }

    /** "Home Mac   Connect": the computer offered on the VPN, above the saved nodes. One tap connects. */
    private fun foundRow(name: String, onConnect: () -> Unit): LinearLayout = ui.horizontal().apply {
        minimumHeight = ui.dp(64)
        setPadding(ui.dp(16), 0, ui.dp(16), 0)
        ui.pressable(this, null, ShellColors.slate50)
        val avatar = FrameLayout(ui.context).apply { background = ui.circle(ShellColors.slate100) }
        avatar.addView(ui.icon(R.drawable.ic_computer_desktop, 20, ShellColors.slate600),
            FrameLayout.LayoutParams(ui.dp(20), ui.dp(20), Gravity.CENTER))
        addView(avatar, LinearLayout.LayoutParams(ui.dp(40), ui.dp(40)).withEndMargin(ui.dp(12)))
        addView(ui.singleLine(ui.text(name, 16f, ShellColors.slate900, bold = true)), LinearLayout.LayoutParams(0, wrap(), 1f))
        addView(ui.text("Connect", 15f, ShellColors.blue700, bold = true), LinearLayout.LayoutParams(wrap(), wrap()).withStartMargin(ui.dp(12)))
        contentDescription = "Connect to $name, found on your VPN"
        setOnClickListener { onConnect() }
    }

    private fun otherWays(callbacks: Callbacks, topMarginDp: Int): LinearLayout = ui.vertical().apply {
        val chevron = ui.icon(R.drawable.ic_chevron_down, 20, ShellColors.slate400)
        val options = ui.vertical()
        val toggle = ui.horizontal().apply {
            setPadding(ui.dp(16), 0, ui.dp(16), 0)
            ui.pressable(this, null, ShellColors.slate50)
            addView(ui.text("Other ways to connect", 15f, ShellColors.slate600), LinearLayout.LayoutParams(0, wrap(), 1f))
            addView(chevron)
        }
        fun apply() {
            options.visibility = if (otherWaysOpen) View.VISIBLE else View.GONE
            chevron.rotation = if (otherWaysOpen) 180f else 0f
            toggle.contentDescription = "Other ways to connect, ${if (otherWaysOpen) "expanded" else "collapsed"}"
        }
        toggle.setOnClickListener {
            otherWaysOpen = !otherWaysOpen
            apply()
        }
        options.addView(ui.divider())
        options.addView(option(R.drawable.ic_link, "Type an address", callbacks.onTypeAddress))
        options.addView(ui.divider())
        options.addView(option(R.drawable.ic_clipboard_document, "Paste a link", callbacks.onPasteLink))
        addView(toggle, LinearLayout.LayoutParams(match(), ui.dp(56)).withTopMargin(ui.dp(topMarginDp)))
        addView(options)
        apply()
    }

    private fun option(iconRes: Int, label: String, onClick: () -> Unit): LinearLayout = ui.horizontal().apply {
        minimumHeight = ui.dp(56)
        setPadding(ui.dp(16), 0, ui.dp(16), 0)
        ui.pressable(this, null, ShellColors.slate50)
        addView(ui.icon(iconRes, 20, ShellColors.slate500), LinearLayout.LayoutParams(ui.dp(20), ui.dp(20)).withEndMargin(ui.dp(12)))
        addView(ui.text(label, 15f, ShellColors.slate900))
        contentDescription = label
        setOnClickListener { onClick() }
    }
}
