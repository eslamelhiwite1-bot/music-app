package app.music.player;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.util.Base64;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/**
 * Mints YouTube poTokens with BotGuard in a hidden WebView.
 * The page has to sit on a youtube.com origin or BotGuard never hands out the
 * webPoSignalOutput minter, so the minter page is loaded with that base URL.
 */
public class BotGuard {
    static final String BASE = "https://www.youtube.com/";
    static final String IT_URL = "https://jnn-pa.googleapis.com/$rpc/google.internal.ytkids.v1.attestation.AttestationService/GenerateIT";

    static volatile WebView wv;
    static volatile boolean loaded = false;
    static final Object lock = new Object();
    static String lastVisitor = "";
    static String token = "";
    static long tokenAt = 0;
    static String bgResponse = null, requestKey = "", potToken = null, lastErr = "";

    public static class Bridge {
        @JavascriptInterface public void log(String s) { Log.add("BotGuard: " + s); }
        @JavascriptInterface public void bgReady(String json) {
            synchronized (lock) {
                try {
                    JSONObject o = new JSONObject(json);
                    if (o.optInt("ok") == 1) { bgResponse = o.optString("response"); requestKey = o.optString("requestKey"); }
                    else lastErr = o.optString("err");
                } catch (Exception e) { lastErr = String.valueOf(e); }
                lock.notifyAll();
            }
        }
        @JavascriptInterface public void potReady(String json) {
            synchronized (lock) {
                try {
                    JSONObject o = new JSONObject(json);
                    if (o.optInt("ok") == 1) potToken = o.optString("token"); else lastErr = o.optString("err");
                } catch (Exception e) { lastErr = String.valueOf(e); }
                lock.notifyAll();
            }
        }
    }

    static String readAsset(Activity a) {
        try {
            InputStream in = a.getAssets().open("po_token.js");
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            in.close();
            return bo.toString("UTF-8");
        } catch (Throwable e) { Log.add("BotGuard: asset read failed " + e); return ""; }
    }

    @SuppressLint("SetJavaScriptEnabled")
    static void init(final Activity a) {
        if (wv != null) return;
        final String js = readAsset(a);
        if (js.length() == 0) return;
        a.runOnUiThread(new Runnable() { public void run() {
            try {
                WebView w = new WebView(a);
                WebSettings s = w.getSettings();
                s.setJavaScriptEnabled(true);
                s.setDomStorageEnabled(true);
                s.setAllowFileAccess(false);
                s.setBlockNetworkLoads(false);
                w.setAlpha(0f);
                w.addJavascriptInterface(new Bridge(), "DJBridge");
                final byte[] page = ("<!doctype html><html><head><meta charset=\"utf-8\"><title>bg</title></head><body><script>"
                        + js + "</script></body></html>").getBytes();
                w.setWebViewClient(new WebViewClient() {
                    @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                        try {
                            if (req.getUrl().toString().startsWith(BASE + "djminter")) {
                                return new WebResourceResponse("text/html", "UTF-8", new ByteArrayInputStream(page));
                            }
                        } catch (Throwable e) { Log.add("BotGuard: intercept failed " + e); }
                        return null;
                    }
                    @Override public void onPageFinished(WebView view, String url) {
                        loaded = true;
                        Log.add("BotGuard: page loaded " + url);
                    }
                });
                w.loadUrl(BASE + "djminter");
                a.addContentView(w, new ViewGroup.LayoutParams(1, 1));
                wv = w;
                Log.add("BotGuard: webview created");
            } catch (Throwable e) { Log.add("BotGuard: init failed " + e); }
        } });
    }

    static void eval(final String js) {
        final WebView w = wv;
        if (w == null) return;
        w.post(new Runnable() { public void run() {
            try { w.evaluateJavascript(js, null); } catch (Throwable e) { Log.add("BotGuard: eval failed " + e); }
        } });
    }

    static String b64(String s) { return Base64.encodeToString(s.getBytes(), Base64.NO_WRAP); }

    /** Blocking. Returns a poToken bound to visitorData, or "" when it cannot be minted. */
    static String get(Activity a, String visitorData) {
        if (visitorData == null || visitorData.length() == 0) return "";
        if (token.length() > 0 && visitorData.equals(lastVisitor) && System.currentTimeMillis() - tokenAt < 3 * 3600 * 1000L) return token;
        init(a);
        long t0 = System.currentTimeMillis();
        while ((wv == null || !loaded) && System.currentTimeMillis() - t0 < 10000) { try { Thread.sleep(150); } catch (Exception e) { } }
        if (wv == null) { Log.add("BotGuard: no webview"); return ""; }
        if (!loaded) Log.add("BotGuard: page not reported loaded, trying anyway");
        try {
            String body = "{\"context\":{\"client\":{\"clientName\":\"WEB\",\"clientVersion\":\"" + Resolver.webCV()
                    + "\",\"hl\":\"en\",\"gl\":\"EG\",\"visitorData\":\"" + visitorData + "\"}},\"engagementType\":\"ENGAGEMENT_TYPE_UNBOUND\"}";
            String challenge = Resolver.http("https://www.youtube.com/youtubei/v1/att/get?prettyPrint=false", body, Resolver.UA_DESK,
                    new String[][]{{"Content-Type", "application/json"}, {"Origin", "https://www.youtube.com"}, {"Referer", "https://www.youtube.com/"}});
            JSONObject ch = new JSONObject(challenge);
            if (!ch.has("bgChallenge")) { Log.add("BotGuard: no challenge in reply"); return ""; }
            synchronized (lock) { bgResponse = null; lastErr = ""; }
            eval("window.djRun('" + b64(challenge) + "','" + b64(visitorData) + "')");
            synchronized (lock) {
                long end = System.currentTimeMillis() + 30000;
                while (bgResponse == null && lastErr.length() == 0 && System.currentTimeMillis() < end) lock.wait(500);
            }
            if (bgResponse == null) { Log.add("BotGuard: snapshot failed " + lastErr); return ""; }
            String itRes = Resolver.http(IT_URL, "[" + JSONObject.quote(requestKey) + "," + JSONObject.quote(bgResponse) + "]", Resolver.UA_DESK,
                    new String[][]{{"Content-Type", "application/json+protobuf"}, {"X-Goog-Api-Key", Resolver.webKey()}, {"Origin", "https://www.youtube.com"}});
            JSONArray arr = new JSONArray(itRes);
            String integrity = arr.optString(0);
            if (integrity.length() == 0) { Log.add("BotGuard: no integrity token " + itRes.length()); return ""; }
            synchronized (lock) { potToken = null; lastErr = ""; }
            eval("window.djMint('" + b64(integrity) + "','" + b64(visitorData) + "')");
            synchronized (lock) {
                long end = System.currentTimeMillis() + 25000;
                while (potToken == null && lastErr.length() == 0 && System.currentTimeMillis() < end) lock.wait(500);
            }
            if (potToken == null) { Log.add("BotGuard: mint failed " + lastErr); return ""; }
            token = potToken; lastVisitor = visitorData; tokenAt = System.currentTimeMillis();
            Log.add("BotGuard: poToken ready (" + token.length() + " chars)");
            return token;
        } catch (Throwable e) {
            Log.add("BotGuard: failed " + e);
            return "";
        }
    }
}
