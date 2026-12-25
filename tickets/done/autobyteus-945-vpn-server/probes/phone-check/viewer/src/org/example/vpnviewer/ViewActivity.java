package org.example.vpnviewer;

import android.app.Activity;
import android.os.Bundle;
import android.util.Log;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.util.Collections;

public class ViewActivity extends Activity {
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        try {
            for (NetworkInterface network : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                for (InetAddress address : Collections.list(network.getInetAddresses())) {
                    Log.i("VPNVIEW", network.getName() + " up=" + network.isUp() + " " + address.getHostAddress());
                }
            }
            Log.i("VPNVIEW", "done");
        } catch (Exception error) {
            Log.e("VPNVIEW", "failed: " + error);
        }
        finish();
    }
}
