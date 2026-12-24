package org.autobyteus.mobile.connection

import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.Inet4Address
import java.net.InetAddress
import java.net.NetworkInterface
import java.net.URL
import java.util.Collections

/** The computer that has just added this phone to its VPN, as the node list asks for it (autobyteus-945). */
interface AddedNodeSource {
    /** Whether one of the phone's own interfaces has an address in the VPN's network. No network traffic. */
    fun onVpn(): Boolean

    /** The name of the computer that has just added this phone, or `null`. */
    fun name(): String?

    /** A pairing link to that computer, or `null` when it no longer offers one. */
    fun pairingLink(): String?
}

/**
 * The phone joined the VPN in the WireGuard app, which this app can't read. So the computer that runs the VPN has a
 * fixed address there, and it answers only a phone it has just added. It is asked only while the phone has an address
 * in the VPN's network, so a phone without it never waits (design D-11).
 */
class AddedNodeFinder(
    private val addresses: () -> List<InetAddress> = ::interfaceAddresses,
    private val nodeOrigin: String = "http://10.94.0.1:8000",
    private val timeoutMs: Int = 3_000,
) : AddedNodeSource {
    override fun onVpn(): Boolean = addresses().any(::isInVpnNetwork)

    override fun name(): String? = ask("GET")?.optString("name")?.trim()?.takeIf { it.isNotEmpty() }

    override fun pairingLink(): String? = ask("POST")?.optString("mobileUrl")?.takeIf { it.isNotBlank() }

    /** The answer's JSON, or `null` for anything but a 200 with JSON: not found is all the screens need to know. */
    private fun ask(method: String): JSONObject? = runCatching {
        val connection = URL("$nodeOrigin/rest/remote-access/added-phone").openConnection() as HttpURLConnection
        try {
            connection.requestMethod = method
            connection.connectTimeout = timeoutMs
            connection.readTimeout = timeoutMs
            connection.setRequestProperty("Accept", "application/json")
            if (method == "POST") {
                // An empty JSON object: without a body Android would send a form content type.
                connection.doOutput = true
                connection.setRequestProperty("Content-Type", "application/json")
                connection.outputStream.use { it.write("{}".toByteArray()) }
            }
            if (connection.responseCode != HttpURLConnection.HTTP_OK) return@runCatching null
            JSONObject(connection.inputStream.bufferedReader().use { it.readText() })
        } finally {
            connection.disconnect()
        }
    }.getOrNull()

    private companion object {
        /** 10.94.0.0/24, the network of every AutoByteus WireGuard VPN. */
        fun isInVpnNetwork(address: InetAddress): Boolean {
            if (address !is Inet4Address) return false
            val bytes = address.address
            return bytes[0] == 10.toByte() && bytes[1] == 94.toByte() && bytes[2] == 0.toByte()
        }

        fun interfaceAddresses(): List<InetAddress> = runCatching {
            Collections.list(NetworkInterface.getNetworkInterfaces()).flatMap { Collections.list(it.inetAddresses) }
        }.getOrDefault(emptyList())
    }
}
