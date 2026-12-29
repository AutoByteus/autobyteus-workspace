package org.autobyteus.mobile.connection

/**
 * Whether a text is a WireGuard configuration: the first of a phone's two codes, meant for the WireGuard app
 * (autobyteus-951). It holds the phone's private key, so only yes or no leaves here: nothing of it is kept, shown or
 * logged.
 */
object WireGuardCode {
    fun matches(text: String): Boolean {
        var hasInterface = false
        var hasPrivateKey = false
        for (line in text.lineSequence().map(String::trim)) {
            if (line.equals("[Interface]", ignoreCase = true)) hasInterface = true
            if (PRIVATE_KEY_LINE.containsMatchIn(line)) hasPrivateKey = true
        }
        return hasInterface && hasPrivateKey
    }

    private val PRIVATE_KEY_LINE = Regex("^PrivateKey\\s*=", RegexOption.IGNORE_CASE)
}
