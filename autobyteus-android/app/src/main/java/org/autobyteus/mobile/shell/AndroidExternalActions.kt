package org.autobyteus.mobile.shell

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.widget.Toast

class AndroidExternalActions(
    private val activity: Activity,
) {
    fun openTailscale() = openApp(TAILSCALE_PACKAGE, "https://tailscale.com/download/android")

    /** The WireGuard app, or its store page when the phone does not have it (autobyteus-951). */
    fun openWireGuard() = openApp(WIREGUARD_PACKAGE, "https://play.google.com/store/apps/details?id=$WIREGUARD_PACKAGE")

    fun hasWireGuard(): Boolean = activity.packageManager.getLaunchIntentForPackage(WIREGUARD_PACKAGE) != null

    private fun openApp(packageName: String, installPage: String) {
        val launchIntent = activity.packageManager.getLaunchIntentForPackage(packageName)
        if (launchIntent != null) {
            activity.startActivity(launchIntent)
        } else {
            openExternal(installPage)
        }
    }

    fun openExternal(url: String) {
        try {
            activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(activity, "No app can open $url", Toast.LENGTH_LONG).show()
        }
    }

    companion object {
        private const val TAILSCALE_PACKAGE = "com.tailscale.ipn"
        private const val WIREGUARD_PACKAGE = "com.wireguard.android"
    }
}
