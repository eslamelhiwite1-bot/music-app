package app.music.player;

import android.app.Activity;
import android.util.Base64;
import android.webkit.JavascriptInterface;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Mints YouTube poTokens with BotGuard. The minter script (po_token.js) runs in the
 * app page itself, which is served on a youtube.com origin because BotGuard only
 * exposes its minter on that origin.
 */
public class BotGuard {
    /** Google's WAA endpoint on youtube.com itself. The older jnn-pa.googleapis.com path answers 404 now. */
    static final String IT_URL = "https://www.youtube.com/api/jnn/v1/GenerateIT";
    static final String WAA_KEY = "AIzaSyDyT5W0Jh49F30Pqqtyfdf7pDLFKLJoAnw";
    /** BotGuard request key used by the web player. */
    static final String REQ_KEY = "O43z0dpjhgX20SCx4KAo";

    static final Object lock = new Object();
    static String lastVisitor = "";
    static String token = "";
    static long tokenAt = 0;
    static String bgResponse = null, requestKey = "", potToken = null, lastErr = "";
    static String integrity = "";
    static long integrityAt = 0;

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

    static void init(Activity a) { }

    static String b64(String s) { return Base64.encodeToString(s.getBytes(), Base64.NO_WRAP); }

    /** Blocking. Returns a poToken bound to the given content (a video id, or the visitor data), or "" when it cannot be minted. */
    static String get(Activity a, String visitorData, String binding) {
        if (visitorData == null || visitorData.length() == 0) return "";
        final String bind = (binding == null || binding.length() == 0) ? visitorData : binding;
        if (token.length() > 0 && bind.equals(lastVisitor) && System.currentTimeMillis() - tokenAt < 3 * 3600 * 1000L) return token;
        try {
            if (integrity.length() == 0 || System.currentTimeMillis() - integrityAt > 10 * 3600 * 1000L) {
                String body = "{\"context\":{\"client\":{\"clientName\":\"WEB\",\"clientVersion\":\"" + Resolver.webCV()
                        + "\",\"hl\":\"en\",\"gl\":\"EG\",\"visitorData\":\"" + visitorData + "\"}},\"engagementType\":\"ENGAGEMENT_TYPE_UNBOUND\"}";
                String challenge = Resolver.httpLog("https://www.youtube.com/youtubei/v1/att/get?prettyPrint=false", body, Resolver.UA_DESK,
                        new String[][]{{"Content-Type", "application/json"}, {"X-Goog-Visitor-Id", visitorData},
                                {"Accept-Language", "en-US,en;q=0.9"}, {"Origin", "https://www.youtube.com"},
                                {"Referer", "https://www.youtube.com/"}}, "att/get");
                if (challenge.startsWith("<")) { Log.add("BotGuard: att/get answered with a web page, not JSON"); return ""; }
                JSONObject ch = new JSONObject(challenge);
                if (!ch.has("bgChallenge")) { Log.add("BotGuard: no challenge in reply"); return ""; }
                synchronized (lock) { bgResponse = null; lastErr = ""; }
                MainActivity.evalJs("window.djRun('" + b64(challenge) + "','" + b64(bind) + "')");
                synchronized (lock) {
                    long end = System.currentTimeMillis() + 30000;
                    while (bgResponse == null && lastErr.length() == 0 && System.currentTimeMillis() < end) lock.wait(500);
                }
                if (bgResponse == null) { Log.add("BotGuard: snapshot failed " + lastErr); return ""; }
                String itRes = Resolver.httpLog(IT_URL, "[" + JSONObject.quote(REQ_KEY) + "," + JSONObject.quote(bgResponse) + "]", Resolver.UA_DESK,
                        new String[][]{{"Content-Type", "application/json+protobuf"}, {"Accept", "application/json"},
                                {"x-goog-api-key", WAA_KEY}, {"x-user-agent", "grpc-web-javascript/0.1"}}, "GenerateIT");
                JSONArray arr = new JSONArray(itRes);
                String it = arr.isNull(0) ? "" : arr.optString(0);
                String fallback = (arr.length() > 3 && !arr.isNull(3)) ? arr.optString(3) : "";
                if (it.length() == 0) {
                    if (fallback.length() > 0) {
                        Log.add("BotGuard: websafe token straight from GenerateIT (" + fallback.length() + " chars)");
                        token = fallback; lastVisitor = bind; tokenAt = System.currentTimeMillis();
                        return token;
                    }
                    Log.add("BotGuard: no integrity token " + itRes.length());
                    return "";
                }
                integrity = it; integrityAt = System.currentTimeMillis();
                Log.add("BotGuard: integrity token (" + it.length() + " chars)");
            }
            synchronized (lock) { potToken = null; lastErr = ""; }
            MainActivity.evalJs("window.djMint('" + b64(integrity) + "','" + b64(bind) + "')");
            synchronized (lock) {
                long end = System.currentTimeMillis() + 25000;
                while (potToken == null && lastErr.length() == 0 && System.currentTimeMillis() < end) lock.wait(500);
            }
            if (potToken == null) { Log.add("BotGuard: mint failed " + lastErr); return ""; }
            token = potToken; lastVisitor = bind; tokenAt = System.currentTimeMillis();
            Log.add("BotGuard: poToken ready (" + token.length() + " chars)");
            return token;
        } catch (Throwable e) {
            Log.add("BotGuard: failed " + e);
            return "";
        }
    }
}
