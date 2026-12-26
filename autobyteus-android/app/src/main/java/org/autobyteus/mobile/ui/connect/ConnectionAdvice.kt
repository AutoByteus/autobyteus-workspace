package org.autobyteus.mobile.ui.connect

import org.autobyteus.mobile.R
import org.autobyteus.mobile.connection.CantReachReason
import org.autobyteus.mobile.connection.ConnectionDiagnosticMapper
import org.autobyteus.mobile.connection.HelpingApp
import org.autobyteus.mobile.shell.AndroidExternalActions

/**
 * What the message screen says and offers: why a node did not open (UIS-006), and what to do with a WireGuard code
 * (UIS-004). [retry] tries the last node again, [scan] opens the scanner.
 */
class ConnectionAdvice(
    private val externalActions: AndroidExternalActions,
    private val retry: () -> Unit,
    private val scan: () -> Unit,
) {
    fun cantReach(nodeName: String, reason: CantReachReason): CantReachScreen.Content {
        val tryAgain = CantReachScreen.Action("Retry", run = retry)
        return CantReachScreen.Content(
            title = if (nodeName.isBlank()) "Can’t connect" else "Can’t reach $nodeName",
            body = ConnectionDiagnosticMapper.cantReachText(reason, nodeName),
            link = when (reason.app) {
                HelpingApp.Tailscale -> CantReachScreen.Action("Open Tailscale") { externalActions.openTailscale() }
                HelpingApp.WireGuard -> wireGuard()
                null -> null
            },
            primary = when {
                reason.scanFirst -> CantReachScreen.Action("Scan", run = scan)
                reason.canRetry -> tryAgain
                else -> null
            },
            secondary = if (reason.scanFirst) tryAgain else CantReachScreen.Action("Scan again", run = scan),
        )
    }

    fun wireGuardCode(): CantReachScreen.Content = CantReachScreen.Content(
        title = "This code is for the WireGuard app",
        body = "Scan it there and turn on its switch. Then come back here.",
        badge = CantReachScreen.Badge.Code,
        primary = wireGuard().copy(trailingIconRes = R.drawable.ic_arrow_top_right_on_square),
        secondary = CantReachScreen.Action("Scan again", run = scan),
    )

    fun oneMoreCode(): CantReachScreen.Content = CantReachScreen.Content(
        title = "One more code to scan",
        body = "This phone is on your VPN. On your computer, press Next, or open Nodes › Phone Setup, and scan that code.",
        badge = CantReachScreen.Badge.Code,
        primary = CantReachScreen.Action("Scan", run = scan),
    )

    private fun wireGuard(): CantReachScreen.Action = CantReachScreen.Action(
        if (externalActions.hasWireGuard()) "Open WireGuard" else "Install WireGuard",
    ) { externalActions.openWireGuard() }
}
