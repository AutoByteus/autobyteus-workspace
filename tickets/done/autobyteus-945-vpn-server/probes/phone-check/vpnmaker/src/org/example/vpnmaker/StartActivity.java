package org.example.vpnmaker;

import android.app.Activity;
import android.content.Intent;
import android.net.VpnService;
import android.os.Bundle;
import android.util.Log;

public class StartActivity extends Activity {
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (VpnService.prepare(this) != null) {
            Log.e("VPNMAKER", "no consent: adb shell appops set org.example.vpnmaker ACTIVATE_VPN allow");
        } else {
            startService(new Intent(this, Maker.class).putExtras(getIntent()));
        }
        finish();
    }
}
