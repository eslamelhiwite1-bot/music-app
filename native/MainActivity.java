package app.music.player;

import android.Manifest;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

public class MainActivity extends Activity {
    /** The page is served on this origin because YouTube's BotGuard only mints tokens there. */
    static final String APP_ORIGIN = "https://www.youtube.com/djapp/";
    static MainActivity live;
    WebView wv;

    /** Runs JavaScript in the app page (the BotGuard minter lives there). */
    static void evalJs(final String js) {
        final MainActivity a = live;
        if (a == null || a.wv == null) return;
        a.runOnUiThread(new Runnable() { public void run() {
            try { a.wv.evaluateJavascript(js, null); } catch (Throwable e) { Log.add("evalJs failed: " + e); }
        } });
    }

    public class Bridge {
        @JavascriptInterface public void get(final int id, final String url) {
            new Thread(new Runnable() { public void run() {
                String out = "";
                try {
                    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                    c.setConnectTimeout(10000); c.setReadTimeout(12000); c.setInstanceFollowRedirects(true);
                    c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 13) DJHwaity");
                    InputStream in = c.getResponseCode() >= 400 ? c.getErrorStream() : c.getInputStream();
                    ByteArrayOutputStream bo = new ByteArrayOutputStream();
                    byte[] buf = new byte[8192]; int n;
                    while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
                    out = bo.toString("UTF-8");
                } catch (Exception e) { out = ""; }
                final String js = "window.__nres(" + id + ",'" + Base64.encodeToString(out.getBytes(), Base64.NO_WRAP) + "')";
                runOnUiThread(new Runnable() { public void run() { wv.evaluateJavascript(js, null); } });
            } }).start();
        }
        @JavascriptInterface public void post(final int id, final String url, final String body) {
            new Thread(new Runnable() { public void run() {
                String out = "";
                try {
                    out = Resolver.http(url, body, "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130 Safari/537.36",
                            new String[][]{{"Content-Type", "application/json"}, {"Origin", "https://music.youtube.com"}, {"Referer", "https://music.youtube.com/"}});
                } catch (Exception e) { out = ""; }
                final String js = "window.__nres(" + id + ",'" + Base64.encodeToString(out.getBytes(), Base64.NO_WRAP) + "')";
                runOnUiThread(new Runnable() { public void run() { wv.evaluateJavascript(js, null); } });
            } }).start();
        }
        @JavascriptInterface public void setQueue(String json, int start, boolean play) { PlayerService.setQueue(MainActivity.this, json, start, play); }
        @JavascriptInterface public void play() { PlayerService.play(); }
        @JavascriptInterface public void pause() { PlayerService.pause(); }
        @JavascriptInterface public void toggle() { PlayerService.toggle(); }
        @JavascriptInterface public void next() { PlayerService.next(); }
        @JavascriptInterface public void prev() { PlayerService.prev(); }
        @JavascriptInterface public void seek(int ms) { PlayerService.seek(ms); }
        @JavascriptInterface public void setShuffle(boolean b) { PlayerService.setShuffle(b); }
        @JavascriptInterface public void setRepeat(int m) { PlayerService.setRepeat(m); }
        @JavascriptInterface public String state() { return PlayerService.state(); }
        @JavascriptInterface public String queue() { return PlayerService.queueJson(); }
        @JavascriptInterface public String fxInfo() { return PlayerService.fxInfo(); }
        @JavascriptInterface public void setFx(String k, float v) { PlayerService.setFxVal(k, v); }
        @JavascriptInterface public void setProviders(String order, boolean offline) { Resolver.order = order; Resolver.offline = offline; }
        @JavascriptInterface public void bgLog(String s) { Log.add("BotGuard: " + s); }
        @JavascriptInterface public void bgReady(String json) { new BotGuard.Bridge().bgReady(json); }
        @JavascriptInterface public void potReady(String json) { new BotGuard.Bridge().potReady(json); }
        @JavascriptInterface public void setClients(String csv) { if (csv != null && csv.trim().length() > 0) Resolver.clients = csv.trim(); }
        @JavascriptInterface public String clients() { return Resolver.clients; }
        @JavascriptInterface public void retry() { PlayerService.retry(); }
        @JavascriptInterface public String log() { return Log.dump(); }
        @JavascriptInterface public void clearLog() { Log.clear(); }
        @JavascriptInterface public void sleep(int minutes) { PlayerService.sleep(minutes); }
        @JavascriptInterface public String dlStart(String id, String url, String meta) { return Downloads.start(MainActivity.this, id, url, meta); }
        @JavascriptInterface public String dlLimits() { return "{\"songs\":" + Downloads.maxSongs(MainActivity.this) + ",\"mb\":" + Downloads.maxMb(MainActivity.this) + "}"; }
        @JavascriptInterface public void setDlLimits(int songs, int mb) { Downloads.setLimits(MainActivity.this, songs, mb); }
        @JavascriptInterface public String dlList() { return Downloads.list(MainActivity.this); }
        @JavascriptInterface public String dlProgress() { return Downloads.progressJson(); }
        @JavascriptInterface public void dlDelete(String id) { Downloads.delete(MainActivity.this, id); }
        @JavascriptInterface public long dlBytes() { return Downloads.totalBytes(MainActivity.this); }
        @JavascriptInterface public String locList() { return Local.list(MainActivity.this); }
        @JavascriptInterface public String locArt(String albumId) { return Local.art(MainActivity.this, albumId); }
        @JavascriptInterface public String dlKeep(String id, String url, String meta) { return Downloads.keep(MainActivity.this, id, url, meta); }
        @JavascriptInterface public void askMusic() { try { MainActivity.this.runOnUiThread(new Runnable() { public void run() { MainActivity.this.askMusicPerm(); } }); } catch (Throwable t) { } }
        @JavascriptInterface public boolean wifi() {
            try {
                ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
                if (cm == null) return true;
                Network n = cm.getActiveNetwork();
                if (n == null) return false;
                NetworkCapabilities c = cm.getNetworkCapabilities(n);
                return c != null && c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI);
            } catch (Throwable t) { return true; }
        }
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        Window w = getWindow();
        w.setStatusBarColor(Color.parseColor("#0b0e17"));
        w.setNavigationBarColor(Color.parseColor("#0e1220"));
        wv = new WebView(this);
        wv.setBackgroundColor(Color.parseColor("#0b0e17"));
        setContentView(wv);
        WebSettings s = wv.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowUniversalAccessFromFileURLs(true);
        wv.addJavascriptInterface(new Bridge(), "Native");
        wv.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                try {
                    String u = req.getUrl().toString();
                    if (u.startsWith(APP_ORIGIN)) {
                        String path = u.substring(APP_ORIGIN.length());
                        int q = path.indexOf('?');
                        if (q >= 0) path = path.substring(0, q);
                        if (path.length() == 0) path = "index.html";
                        String mime = path.endsWith(".js") ? "application/javascript"
                                : path.endsWith(".css") ? "text/css"
                                : path.endsWith(".html") ? "text/html" : "application/octet-stream";
                        InputStream in = getAssets().open(path);
                        return new WebResourceResponse(mime, "UTF-8", in);
                    }
                } catch (Throwable e) { Log.add("asset intercept failed: " + e); }
                return null;
            }
        });
        wv.setWebChromeClient(new WebChromeClient());
        live = this;
        Resolver.setContext(this);
        BotGuard.init(this);
        wv.loadUrl(APP_ORIGIN + "index.html");
        if (Build.VERSION.SDK_INT >= 33) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS, "android.permission.READ_MEDIA_AUDIO"}, 1);
        } else {
            requestPermissions(new String[]{Manifest.permission.READ_EXTERNAL_STORAGE}, 1);
        }
    }

    void askMusicPerm() {
        try {
            if (Build.VERSION.SDK_INT >= 33) requestPermissions(new String[]{"android.permission.READ_MEDIA_AUDIO"}, 2);
            else requestPermissions(new String[]{Manifest.permission.READ_EXTERNAL_STORAGE}, 2);
        } catch (Throwable t) { }
    }

    @Override public void onBackPressed() {
        wv.evaluateJavascript("(window.hwBack?window.hwBack():0)", new ValueCallback<String>() {
            public void onReceiveValue(String v) { if (!"1".equals(v)) MainActivity.super.onBackPressed(); }
        });
    }
}
