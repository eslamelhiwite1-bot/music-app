package app.music.player;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.view.ViewGroup;

import org.json.JSONArray;
import org.json.JSONObject;

/** Mints YouTube poTokens with BotGuard inside a hidden WebView. */
public class BotGuard {
    static final String ASSET = "file:///android_asset/po_token.html";
    static final String IT_URL = "https://jnn-pa.googleapis.com/$rpc/google.internal.ytkids.v1.attestation.AttestationService/GenerateIT";

    static volatile WebView wv;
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

    @SuppressLint("SetJavaScriptEnabled")
    static void init(final Activity a) {
        if (wv != null) return;
        new Handler(Looper.getMainLooper()).post(new Runnable() { public void run() {
            try {
                WebView w = new WebView(a);
                w.setAlpha(0f);
                WebSettings s = w.getSettings();
                s.setJavaScriptEnabled(true);
                s.setDomStorageEnabled(true);
                s.setAllowFileAccess(true);
                s.setBlockNetworkLoads(false);
                w.addJavascriptInterface(new Bridge(), "DJBridge");
                w.setWebViewClient(new WebViewClient());
                w.loadUrl(ASSET);
                a.addContentView(w, new ViewGroup.LayoutParams(1, 1));
                wv = w;
                Log.add("BotGuard: webview started");
            } catch (Throwable e) { Log.add("BotGuard: init failed " + e); }
        } });
    }

    static void eval(final String js) {
        new Handler(Looper.getMainLooper()).post(new Runnable() { public void run() {
            try { if (wv != null) wv.evaluateJavascript(js, null); } catch (Throwable e) { Log.add("BotGuard: eval failed " + e); }
        } });
    }

    static String b64(String s) { return Base64.encodeToString(s.getBytes(), Base64.NO_WRAP); }

    /** Blocking. Returns a poToken bound to visitorData, or "" when it cannot be minted. */
    static String get(Activity a, String visitorData) {
        if (visitorData == null || visitorData.length() == 0) return "";
        if (token.length() > 0 && visitorData.equals(lastVisitor) && System.currentTimeMillis() - tokenAt < 3 * 3600 * 1000L) return token;
        if (wv == null) init(a);
        long t0 = System.currentTimeMillis();
        while (wv == null && System.currentTimeMillis() - t0 < 8000) { try { Thread.sleep(100); } catch (Exception e) { } }
        if (wv == null) { Log.add("BotGuard: webview never started"); return ""; }
        try { Thread.sleep(1200); } catch (Exception e) { }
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
