package org.autobyteus.mobile.connection

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.IOException
import java.net.SocketTimeoutException
import java.net.UnknownHostException
import javax.net.ssl.SSLHandshakeException

class ConnectionDiagnosticMapperTest {
    private val testHost = "test-desktop.example-tailnet.ts.net"

    private fun ConnectionDiagnostic.texts() = listOf(title, message, recoveryAction)

    private fun assertNoAddress(diagnostic: ConnectionDiagnostic) {
        for (text in diagnostic.texts()) {
            for (part in listOf(testHost, "test-desktop", "example-tailnet", "ts.net", "://", "Unable to resolve", "Details")) {
                assertFalse("\"$text\" contains \"$part\"", text.contains(part))
            }
        }
    }

    // autobyteus-435 REQ-007, AC-007-1: an HTTP error other than 401/403 names the node and what to try, in plain words.
    @Test
    fun anHttpErrorNamesTheNodeAndWhatToTryWithNoAddressOrTechnicalWords() {
        for (code in listOf(500, 502, 503, 404)) {
            val diagnostic = ConnectionDiagnosticMapper.fromHttpStatus(code, "Office Mac")
            assertEquals("Can’t open Office Mac", diagnostic.title)
            assertEquals("Office Mac answered, but its page didn’t open (error $code).", diagnostic.message)
            assertEquals("Check that AutoByteus is running on the computer, then tap Retry.", diagnostic.recoveryAction)
            assertNoAddress(diagnostic)
            for (text in diagnostic.texts()) {
                for (word in listOf("HTTP", "URL", "/mobile", "mobile shell")) assertFalse("\"$text\" contains \"$word\"", text.contains(word))
            }
        }
    }

    @Test
    fun the401And403OverlaysAreUnchanged() {
        assertEquals("Pair this phone again", ConnectionDiagnosticMapper.fromHttpStatus(401, "Office Mac").title)
        assertEquals("Phone credential was rejected", ConnectionDiagnosticMapper.fromHttpStatus(403, "Office Mac").title)
    }

    // autobyteus-433 AC-008: an exception's text (here an unresolved host's name) never reaches a diagnostic.
    @Test
    fun aStatusCheckExceptionNamingAHostGivesNoHostOrExceptionTextInAnyText() {
        val errors = listOf(
            UnknownHostException("Unable to resolve host \"$testHost\": No address associated with hostname"),
            IOException("Failed to connect to $testHost/100.64.0.7:443"),
            SSLHandshakeException("Hostname $testHost not verified"),
            IllegalStateException("Unexpected answer from https://$testHost/rest/remote-access/status"),
            SocketTimeoutException("timeout connecting to $testHost"),
        )
        for (error in errors) assertNoAddress(ConnectionDiagnosticMapper.fromException(error))
        assertEquals("The phone could not reach the node.", ConnectionDiagnosticMapper.fromException(UnknownHostException("x")).message)
        assertEquals("The connection check failed.", ConnectionDiagnosticMapper.fromException(IllegalStateException("x")).message)
        assertEquals(null, ConnectionDiagnosticMapper.answeredReasonFor(ConnectionDiagnosticMapper.fromException(errors[0])))
    }

    // AC-007: the in-page overlays' texts, word for word; none takes a URL.
    @Test
    fun thePageLoadFailureNamesTheNodeAndGivesThePlainAdvice() {
        val diagnostic = ConnectionDiagnosticMapper.pageLoadFailed("Test Desktop")
        assertEquals(ConnectionFailureKind.WebViewLoadFailed, diagnostic.kind)
        assertEquals("Can’t reach Test Desktop", diagnostic.title)
        assertEquals("Check this phone’s network, and that the computer is on and awake.", diagnostic.message)
        assertEquals("Then tap Retry.", diagnostic.recoveryAction)
    }

    @Test
    fun theOtherPageAndAddressTextsCarryNoAddress() {
        assertEquals(
            listOf("This link can’t open here", "AutoByteus on your phone opens only its own pages.", "Tap Retry to go back to your runs."),
            ConnectionDiagnosticMapper.linkBlocked().texts(),
        )
        assertEquals(ConnectionFailureKind.UnsafeNavigationBlocked, ConnectionDiagnosticMapper.linkBlocked().kind)
        assertEquals(
            listOf("No app can open this link", "No app on this phone opens this kind of link.", "Tap Retry to go back to your runs."),
            ConnectionDiagnosticMapper.noAppForLink().texts(),
        )
        assertEquals(
            listOf("Can’t pick files", "This phone has no app for picking files.", "Install or turn on a file manager, then try again."),
            ConnectionDiagnosticMapper.noFilePicker().texts(),
        )
        assertEquals(
            listOf("Check the address", "The address could not be read.", "Check the address and try again."),
            ConnectionDiagnosticMapper.invalidUrl().texts(),
        )
        assertEquals(
            listOf("This address has no extra protection", "A plain http:// address needs the tick in Type an address.", "Tick the box to use it."),
            ConnectionDiagnosticMapper.httpNeedsAcknowledgement().texts(),
        )
        for (diagnostic in listOf(ConnectionDiagnosticMapper.linkBlocked(), ConnectionDiagnosticMapper.noAppForLink(), ConnectionDiagnosticMapper.noFilePicker(), ConnectionDiagnosticMapper.invalidUrl())) {
            assertNoAddress(diagnostic)
        }
    }

    @Test
    fun noDiagnosticFunctionTakesAUrlOrADescription() {
        val parameterNames = ConnectionDiagnosticMapper::class.java.declaredMethods
            .filter { java.lang.reflect.Modifier.isPublic(it.modifiers) && !it.isSynthetic }
            .flatMap { method -> method.parameterTypes.map { method.name to it } }
        val textParameters = parameterNames.filter { (_, type) -> type == String::class.java }.map { (name, _) -> name }.toSet()
        // Each String is the node's shown name, never its address (fromHttpStatus: autobyteus-435 REQ-007).
        assertEquals(setOf("cantReachText", "phoneAccessDisabled", "pageLoadFailed", "fromHttpStatus"), textParameters)
    }
    @Test
    fun mapsDisabledStatusToTailscaleRelevantRecoveryCopy() {
        val diagnostic = ConnectionDiagnosticMapper.phoneAccessDisabled("Home Desktop")

        assertEquals(ConnectionFailureKind.PhoneAccessDisabled, diagnostic.kind)
        assertTrue(diagnostic.recoveryAction.contains("Nodes › Phone Setup"))
        assertEquals("Home Desktop is reachable, but Phone access is off.", diagnostic.message)
    }

    @Test
    fun mapsNetworkExceptionToTailscaleRecoveryHints() {
        val diagnostic = ConnectionDiagnosticMapper.fromException(SocketTimeoutException("timeout"))

        assertEquals(ConnectionFailureKind.NetworkUnreachable, diagnostic.kind)
        assertTrue(diagnostic.recoveryAction.contains("Tailscale"))
        assertTrue(diagnostic.recoveryAction.contains("split tunneling"))
    }

    @Test
    fun givesTheDesignsReasonByTheKindOfAddressAndWhetherThePhoneIsOnTheVpn() {
        fun text(way: ConnectionWay, onVpn: Boolean) =
            ConnectionDiagnosticMapper.cantReachText(CantReachReason.unanswered(way, onVpn), "Home Mac")

        assertEquals("Turn on Tailscale on this phone.", text(ConnectionWay.Tailscale, onVpn = false))
        assertEquals(
            "This connection uses Tailscale, and WireGuard is on instead. On your computer, open Nodes › Phone Setup and scan its code.",
            text(ConnectionWay.Tailscale, onVpn = true),
        )
        assertEquals("Turn on the switch in WireGuard.", text(ConnectionWay.Vpn, onVpn = false))
        assertEquals("Home Mac didn’t answer. Check that the computer is on and awake.", text(ConnectionWay.Vpn, onVpn = true))
        listOf(false, true).forEach { onVpn ->
            assertEquals("Connect this phone to the same Wi-Fi as the computer.", text(ConnectionWay.HomeNetwork, onVpn))
            assertEquals(
                "Home Mac didn’t answer. Check this phone’s network, and that the computer is on and awake.",
                text(ConnectionWay.Other, onVpn),
            )
        }
    }

    @Test
    fun anAppIsOfferedOnlyWhereItHelps_andScanStandsFirstOnlyWhereRetryCannotHelp() {
        assertEquals(
            mapOf(CantReachReason.TailscaleOff to HelpingApp.Tailscale, CantReachReason.VpnOff to HelpingApp.WireGuard),
            CantReachReason.values().mapNotNull { reason -> reason.app?.let { reason to it } }.toMap(),
        )
        assertEquals(listOf(CantReachReason.TailscaleReplaced), CantReachReason.values().filter { it.scanFirst })
    }

    @Test
    fun anAnswerGivesItsReason() {
        assertEquals(
            CantReachReason.NoAnswer,
            ConnectionDiagnosticMapper.answeredReasonFor(ConnectionDiagnosticMapper.fromHttpStatus(502, "Docker node 2")),
        )
        assertEquals(
            CantReachReason.PhoneAccessOff,
            ConnectionDiagnosticMapper.answeredReasonFor(ConnectionDiagnosticMapper.phoneAccessDisabled("Docker node 2")),
        )
        assertEquals("That isn’t an AutoByteus QR code.", ConnectionDiagnosticMapper.cantReachText(CantReachReason.NotAnAutoByteusCode, ""))
        assertEquals(false, CantReachReason.NotAnAutoByteusCode.canRetry)
    }
}
