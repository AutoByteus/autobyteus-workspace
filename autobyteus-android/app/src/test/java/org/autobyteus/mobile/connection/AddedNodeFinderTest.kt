package org.autobyteus.mobile.connection

import org.autobyteus.mobile.media.TinyHttpServer
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.net.InetAddress

class AddedNodeFinderTest {
    private var answer: (TinyHttpServer.Request) -> TinyHttpServer.Response = { TinyHttpServer.Response(404) }
    private val node = TinyHttpServer { answer(it) }

    @After
    fun closeNode() = node.close()

    private fun finder(vararg addresses: String) = AddedNodeFinder(
        addresses = { addresses.map { InetAddress.getByName(it) } },
        nodeOrigin = node.origin,
        timeoutMs = 2_000,
    )

    private fun json(body: String) = TinyHttpServer.Response(200, mapOf("Content-Type" to "application/json"), body.toByteArray())

    @Test
    fun onlyAnAddressInTheVpnsNetworkCountsAsOnTheVpn() {
        assertTrue(finder("192.168.1.20", "10.94.0.5").onVpn())
        assertFalse(finder("192.168.1.20", "10.94.1.5", "10.95.0.5", "100.64.0.5", "::1").onVpn())
        assertFalse(finder().onVpn())
    }

    @Test
    fun theNameComesFromTheNodesAddedPhoneRoute() {
        answer = { json("""{"name":" Home Mac "}""") }

        assertEquals("Home Mac", finder().name())

        val request = node.requests.single()
        assertEquals("GET", request.method)
        assertEquals("/rest/remote-access/added-phone", request.path)
    }

    @Test
    fun anythingButANamedNodeIsNotFound() {
        assertNull("404", finder().name())
        answer = { json("<html>") }
        assertNull("not JSON", finder().name())
        answer = { json("""{"name":"  "}""") }
        assertNull("no name", finder().name())
        node.close()
        assertNull("nothing there", finder().name())
    }

    @Test
    fun theLinkIsAskedForWithAJsonPost() {
        answer = { json("""{"mobileUrl":"http://10.94.0.1:8000/mobile?pairing=abc"}""") }

        assertEquals("http://10.94.0.1:8000/mobile?pairing=abc", finder().pairingLink())

        val request = node.requests.single()
        assertEquals("POST", request.method)
        assertEquals("/rest/remote-access/added-phone", request.path)
        assertEquals("application/json", request.header("Content-Type"))
    }

    @Test
    fun aNodeThatNoLongerOffersThePhoneGivesNoLink() {
        assertNull(finder().pairingLink())
    }
}
