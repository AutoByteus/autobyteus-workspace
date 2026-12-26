package org.autobyteus.mobile.connection

import java.net.InetAddress

/** By which network a node's address reaches its computer, read from the address alone (autobyteus-951, D-10). */
enum class ConnectionWay(val label: String) {
    Vpn("VPN"),
    Tailscale("Tailscale"),
    HomeNetwork("Wi-Fi"),
    Other("Other address");

    companion object {
        /** [host] as a saved node holds it: a name, an IPv4 address or an IPv6 address. Nothing is looked up. */
        fun of(host: String): ConnectionWay {
            val name = host.trim().removePrefix("[").removeSuffix("]").removeSuffix(".").lowercase()
            if (name.contains(':')) return if (isTailscaleIpv6(name)) Tailscale else Other
            val bytes = ipv4(name) ?: return when {
                name.endsWith(".ts.net") -> Tailscale
                name.endsWith(".local") -> HomeNetwork
                else -> Other
            }
            return when {
                isVpnAddress(bytes) -> Vpn
                bytes[0] == 100 && bytes[1] in 64..127 -> Tailscale
                bytes[0] == 192 && bytes[1] == 168 -> HomeNetwork
                else -> Other
            }
        }

        /** 10.94.0.0/24, the network of every AutoByteus VPN. */
        fun isVpnAddress(bytes: List<Int>): Boolean = bytes.size == 4 && bytes[0] == 10 && bytes[1] == 94 && bytes[2] == 0

        private fun ipv4(host: String): List<Int>? {
            val parts = host.split('.')
            if (parts.size != 4) return null
            return parts.map { part ->
                part.takeIf { it.isNotEmpty() && it.length <= 3 && it.all(Char::isDigit) }?.toInt()?.takeIf { it <= 255 }
                    ?: return null
            }
        }

        /** fd7a:115c:a1e0::/48. A text with ':' is an address, so reading it asks no name server. */
        private fun isTailscaleIpv6(host: String): Boolean {
            val bytes = runCatching { InetAddress.getByName(host).address }.getOrNull() ?: return false
            val prefix = intArrayOf(0xfd, 0x7a, 0x11, 0x5c, 0xa1, 0xe0)
            return bytes.size == 16 && prefix.indices.all { bytes[it].toInt() and 0xff == prefix[it] }
        }
    }
}
