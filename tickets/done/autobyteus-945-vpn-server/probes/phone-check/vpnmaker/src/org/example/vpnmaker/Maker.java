package org.example.vpnmaker;

import android.content.Intent;
import android.net.VpnService;
import android.os.ParcelFileDescriptor;
import android.util.Log;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;

public class Maker extends VpnService {
    private ParcelFileDescriptor tunnel;
    private ServerSocket listener;

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        close();
        if (intent == null || intent.getBooleanExtra("stop", false)) {
            Log.i("VPNMAKER", "stopped");
            stopSelf();
            return START_NOT_STICKY;
        }
        Builder builder = new Builder().setSession("check").addRoute("10.94.0.0", 24);
        for (String address : intent.getStringExtra("addresses").split(",")) builder.addAddress(address, 32);
        tunnel = builder.establish();
        Log.i("VPNMAKER", "established " + intent.getStringExtra("addresses") + " " + (tunnel != null));
        String forward = intent.getStringExtra("forward");
        if (forward != null) listen(forward);
        return START_NOT_STICKY;
    }

    private void listen(String forward) {
        String[] target = forward.split(":");
        new Thread(() -> {
            try {
                listener = new ServerSocket(8000);
                while (true) {
                    Socket client = listener.accept();
                    Socket node = new Socket();
                    node.bind(null);
                    protect(node);
                    node.connect(new InetSocketAddress(target[0], Integer.parseInt(target[1])), 3000);
                    pipe(client, node);
                    pipe(node, client);
                }
            } catch (IOException error) {
                Log.i("VPNMAKER", "listener ended: " + error.getMessage());
            }
        }).start();
    }

    private static void pipe(Socket from, Socket to) {
        new Thread(() -> {
            try (InputStream in = from.getInputStream(); OutputStream out = to.getOutputStream()) {
                byte[] buffer = new byte[8192];
                for (int read = in.read(buffer); read >= 0; read = in.read(buffer)) {
                    out.write(buffer, 0, read);
                    out.flush();
                }
            } catch (IOException ignored) {
                // one side closed
            }
        }).start();
    }

    private void close() {
        try {
            if (listener != null) listener.close();
            if (tunnel != null) tunnel.close();
        } catch (IOException ignored) {
            // already closed
        }
        listener = null;
        tunnel = null;
    }

    @Override public void onDestroy() {
        close();
        super.onDestroy();
    }
}
