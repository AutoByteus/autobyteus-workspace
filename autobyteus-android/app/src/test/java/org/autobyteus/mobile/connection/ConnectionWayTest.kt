package org.autobyteus.mobile.connection

import org.junit.Assert.assertEquals
import org.junit.Test

class ConnectionWayTest {
    private fun assertWay(way: ConnectionWay, vararg hosts: String) =
        hosts.forEach { assertEquals(it, way, ConnectionWay.of(it)) }

    @Test
    fun theVpnIsItsOwnNetworkOnly() {
        assertWay(ConnectionWay.Vpn, "10.94.0.1", "10.94.0.200")
        assertWay(ConnectionWay.Other, "10.94.1.1", "10.0.0.5", "172.16.4.2", "172.31.0.1")
    }

    @Test
    fun tailscalesAddressesAndNames() {
        assertWay(ConnectionWay.Tailscale, "100.64.0.1", "100.127.255.254", "test-desktop.example-tailnet.ts.net", "Test.Example-Tailnet.TS.NET.",
            "fd7a:115c:a1e0::1", "[fd7a:115c:a1e0:ab12:4843:cd96:6258:1]")
        assertWay(ConnectionWay.Other, "100.63.255.255", "100.128.0.1", "fd7a:115c:a1e1::1", "ts.net.example.com")
    }

    @Test
    fun aHomeNetworksAddress() {
        assertWay(ConnectionWay.HomeNetwork, "192.168.1.25", "test-node.local")
    }

    @Test
    fun everythingElseIsAnotherAddress() {
        assertWay(ConnectionWay.Other, "203.0.113.10", "node.example.com", "2001:db8::1", "999.1.1.1", "192.168.1")
    }
}
