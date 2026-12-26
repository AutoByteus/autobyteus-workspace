package org.autobyteus.mobile.connection

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

// Configurations with a placeholder where the key stands; nothing real.
class WireGuardCodeTest {
    @Test
    fun aConfigurationWithAPrivateKeyIsAWireGuardCode() {
        assertTrue(WireGuardCode.matches("[Interface]\nPrivateKey = placeholder\nAddress = 10.94.0.3/32\n\n[Peer]\n"))
        assertTrue(WireGuardCode.matches("# home\r\n  [interface]\r\nListenPort = 51820\r\nprivatekey=placeholder\r\n"))
    }

    @Test
    fun otherTextsAreNot() {
        listOf(
            "",
            "http://203.0.113.10:8000/mobile?pairing=abc",
            "[Interface]",
            "PrivateKey = placeholder",
            "[Peer]\nPrivateKey = placeholder",
            "The [Interface] section holds the PrivateKey = line.",
        ).forEach { assertFalse(it, WireGuardCode.matches(it)) }
    }
}
