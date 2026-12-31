package app.music.player;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;

/** Finds a playable URL for a track. Order: YouTube (client chain), Audius full track, Deezer 30s preview. */
public class Resolver {
    static final String UA_DESK = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
    static android.app.Activity appCtx;
    static void setContext(android.app.Activity a) { appCtx = a; }
    /** Order the resolver tries YouTube clients in. Editable from the app so a dead one can be dropped without a rebuild. */
    static volatile String clients = "web,visionos,android_vr,ios,tv_embed";
    static volatile String webCV = "", webVD = "", webKey = "";

    static String rx(String s, String pat) {
        java.util.regex.Matcher m = java.util.regex.Pattern.compile(pat).matcher(s);
        return m.find() ? m.group(1) : "";
    }

    /** Reads the live WEB client version, visitor id and api key from YouTube's own home page. */
    static synchronized void webConfig() {
        if (webCV.length() > 0 && webVD.length() > 0) return;
        try {
            String h = http("https://www.youtube.com/", null, UA_DESK, new String[][]{{"Accept-Language", "en-US,en;q=0.9"}});
            String cv = rx(h, "\"INNERTUBE_CLIENT_VERSION\":\"([^\"]+)\"");
            String vd = rx(h, "\"VISITOR_DATA\":\"([^\"]+)\"");
            String k = rx(h, "\"INNERTUBE_API_KEY\":\"([^\"]+)\"");
            if (cv.length() > 0 && vd.length() > 0) { webCV = cv; webVD = vd; webKey = k; Log.add("YT WEB config " + cv); }
            else Log.add("YT WEB: no config in home page");
        } catch (Exception e) { Log.add("YT WEB config failed: " + e); }
    }

    static String webCV() { webConfig(); return webCV; }
    static String webKey() { webConfig(); return webKey; }

    public static class Res {
        public String url = "";
        public String ua = "";
        public String src = "";
        public String err = "";
        /** Set when the app could not find the exact song and plays another one by the same artist. */
        public String sub = "";
        public String subA = "";
    }

    static String http(String url, String body, String ua, String[][] headers) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(8000); c.setReadTimeout(10000); c.setInstanceFollowRedirects(true);
        c.setRequestProperty("User-Agent", ua);
        if (headers != null) for (String[] h : headers) c.setRequestProperty(h[0], h[1]);
        if (body != null) {
            c.setDoOutput(true);
            c.setRequestMethod("POST");
            OutputStream os = c.getOutputStream();
            os.write(body.getBytes("UTF-8"));
            os.close();
        }
        InputStream in = c.getResponseCode() >= 400 ? c.getErrorStream() : c.getInputStream();
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        byte[] buf = new byte[8192]; int n;
        while (in != null && (n = in.read(buf)) > 0) bo.write(buf, 0, n);
        return bo.toString("UTF-8");
    }

    /** Same as http(), but logs the status line, content type and first bytes - for endpoints that
     *  sometimes answer with an HTML page instead of JSON. */
    static String httpLog(String url, String body, String ua, String[][] headers, String tag) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(8000); c.setReadTimeout(10000); c.setInstanceFollowRedirects(true);
        c.setRequestProperty("User-Agent", ua);
        if (headers != null) for (String[] h : headers) c.setRequestProperty(h[0], h[1]);
        if (body != null) {
            c.setDoOutput(true);
            c.setRequestMethod("POST");
            OutputStream os = c.getOutputStream();
            os.write(body.getBytes("UTF-8"));
            os.close();
        }
        int code = c.getResponseCode();
        String ct = String.valueOf(c.getContentType());
        InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        byte[] buf = new byte[8192]; int n;
        while (in != null && (n = in.read(buf)) > 0) bo.write(buf, 0, n);
        String out = bo.toString("UTF-8");
        String head = out.substring(0, Math.min(140, out.length())).replace('\n', ' ').replace('\r', ' ');
        Log.add(tag + " http " + code + " ct=" + ct + " len=" + out.length() + " :: " + head);
        return out;
    }

    static class Pick { String url = ""; long len = 0; }

    static Pick pickAudio(JSONObject d) {
        Pick p = new Pick();
        try {
            JSONObject sd = d.optJSONObject("streamingData");
            if (sd == null) return p;
            JSONArray f = sd.optJSONArray("adaptiveFormats");
            if (f == null) return p;
            int bestBr = -1, anyBr = -1; Pick any = new Pick();
            for (int i = 0; i < f.length(); i++) {
                JSONObject x = f.getJSONObject(i);
                String mt = x.optString("mimeType");
                if (!mt.startsWith("audio") || !x.has("url")) continue;
                int br = x.optInt("bitrate");
                long len = Long.parseLong(x.optString("contentLength", "0"));
                if (mt.contains("mp4") && br > bestBr) { bestBr = br; p.url = x.getString("url"); p.len = len; }
                if (br > anyBr) { anyBr = br; any.url = x.getString("url"); any.len = len; }
            }
            return p.url.length() > 0 ? p : any;
        } catch (Exception e) { return p; }
    }

    static String visitor = "";
    static final String VOS_UA = "com.google.visionos.youtube/1.04(RealityDevice17,1; U; CPU visionOS 26_6_0 like Mac OS X; US)";
    static final String VOS_CLIENT = "\"clientName\":\"VISIONOS\",\"clientVersion\":\"1.04\",\"clientScreen\":\"WATCH\",\"platform\":\"MOBILE\",\"osName\":\"visionOS\",\"osVersion\":\"26.6.0.23O770\",\"deviceMake\":\"Apple\",\"deviceModel\":\"RealityDevice17,1\",\"gl\":\"EG\",\"hl\":\"en\",\"utcOffsetMinutes\":0";

    static String[][] vosHeaders(String v) {
        return v.length() > 0
            ? new String[][]{{"Content-Type", "application/json"}, {"X-Goog-Api-Format-Version", "2"}, {"X-YouTube-Client-Name", "101"}, {"X-YouTube-Client-Version", "1.04"}, {"X-Goog-Visitor-Id", v}}
            : new String[][]{{"Content-Type", "application/json"}, {"X-Goog-Api-Format-Version", "2"}, {"X-YouTube-Client-Name", "101"}, {"X-YouTube-Client-Version", "1.04"}};
    }

    static String mintVisitor() {
        try {
            String out = http("https://www.youtube.com/youtubei/v1/visitor_id?prettyPrint=false", "{\"context\":{\"client\":{" + VOS_CLIENT + "}}}", VOS_UA, vosHeaders(""));
            String v = new JSONObject(out).getJSONObject("responseContext").optString("visitorData");
            if (v.length() > 0) visitor = v;
        } catch (Exception e) { Log.add("visitor_id failed: " + e); }
        return visitor;
    }

    /**
     * Full-length probe. Untokened googlevideo links from the IOS / Android VR clients answer the first
     * byte, then refuse after about 786 KB (the song dies after ~30 s). So ask for the LAST byte.
     */
    static String deep(String url, String ua, long len) {
        long at = len > 1 ? len - 1 : 1048576L;
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(8000); c.setReadTimeout(10000); c.setInstanceFollowRedirects(true);
            c.setRequestProperty("User-Agent", ua);
            c.setRequestProperty("Range", "bytes=" + at + "-" + at);
            int code = c.getResponseCode();
            if (code == 200 || code == 206 || (code == 416 && len <= 1)) return "";
            return "HTTP " + code + " at byte " + at;
        } catch (Exception e) { return String.valueOf(e); }
    }

    /** WEB client + a BotGuard poToken: the path that works when anonymous clients are refused. */
    static String[] youtubeWeb(String vid) {
        webConfig();
        if (webCV.length() == 0 || webVD.length() == 0) { Log.add("YT WEB: no config"); return null; }
        String[] r = webTry(vid, vid);
        if (r != null) return r;
        Log.add("YT WEB: retrying with a session-bound token");
        return webTry(vid, webVD);
    }

    /** One WEB player attempt with a poToken bound to `bind` (a video id, or the visitor data for a session token). */
    static String[] webTry(String vid, String bind) {
        String pot = "";
        try { if (appCtx != null) pot = BotGuard.get(appCtx, webVD, bind); } catch (Throwable e) { Log.add("YT WEB: token error " + e); }
        if (pot.length() == 0) { Log.add("YT WEB: no poToken"); return null; }
        try {
            String body = "{\"context\":{\"client\":{\"clientName\":\"WEB\",\"clientVersion\":\"" + webCV
                    + "\",\"hl\":\"en\",\"gl\":\"EG\",\"visitorData\":\"" + webVD + "\"}},"
                    + "\"videoId\":\"" + vid + "\",\"contentCheckOk\":true,\"racyCheckOk\":true,"
                    + "\"serviceIntegrityDimensions\":{\"poToken\":\"" + pot + "\"}}";
            String url = "https://www.youtube.com/youtubei/v1/player?prettyPrint=false" + (webKey.length() > 0 ? "&key=" + webKey : "");
            String out = http(url, body, UA_DESK, new String[][]{
                    {"Content-Type", "application/json"}, {"X-Goog-Visitor-Id", webVD},
                    {"Origin", "https://www.youtube.com"}, {"Referer", "https://www.youtube.com/"}});
            JSONObject d = new JSONObject(out);
            Pick p = pickAudio(d);
            if (p.url.length() == 0) {
                JSONObject ps = d.optJSONObject("playabilityStatus");
                Log.add("YT WEB no stream: " + (ps == null ? "none" : ps.optString("status") + " " + ps.optString("reason")) + " (bind " + (bind.equals(webVD) ? "session" : "video") + ", pot " + pot.length() + ")");
                return null;
            }
            String u = p.url;
            if (u.indexOf("pot=") < 0) u = u + "&pot=" + android.net.Uri.encode(pot);
            String bad = deep(u, UA_DESK, p.len);
            if (bad.length() > 0) { Log.add("YT WEB url cut off: " + bad); return null; }
            Log.add("YT WEB ok (poToken, probed to the last byte)");
            return new String[]{u, UA_DESK};
        } catch (Exception e) { Log.add("YT WEB error: " + e); return null; }
    }

    /** Resolves a YouTube audio stream that survives to the last byte. Returns {url, ua} or null. */
    static String[] ytStream(String vid) {
        if (clients.contains("web")) {
            String[] w = youtubeWeb(vid);
            if (w != null) return w;
        }
        String[][] list = new String[][]{
            {"VISIONOS", null, VOS_UA},
            {"ANDROID_VR", "{\"context\":{\"client\":{\"clientName\":\"ANDROID_VR\",\"clientVersion\":\"1.60.19\",\"deviceMake\":\"Oculus\",\"deviceModel\":\"Quest 3\",\"androidSdkVersion\":32,\"osName\":\"Android\",\"osVersion\":\"12L\",\"hl\":\"en\"}},\"videoId\":\"%V\",\"contentCheckOk\":true,\"racyCheckOk\":true}",
             "com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip"},
            {"IOS", "{\"context\":{\"client\":{\"clientName\":\"IOS\",\"clientVersion\":\"20.10.4\",\"deviceMake\":\"Apple\",\"deviceModel\":\"iPhone16,2\",\"osName\":\"iPhone\",\"osVersion\":\"18.3.2.22D82\",\"hl\":\"en\"}},\"videoId\":\"%V\",\"contentCheckOk\":true,\"racyCheckOk\":true}",
             "com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)"},
            {"TV_EMBED", "{\"context\":{\"client\":{\"clientName\":\"TVHTML5_SIMPLY_EMBEDDED_PLAYER\",\"clientVersion\":\"2.0\",\"hl\":\"en\"},\"thirdParty\":{\"embedUrl\":\"https://www.youtube.com/\"}},\"videoId\":\"%V\",\"contentCheckOk\":true,\"racyCheckOk\":true}",
             "Mozilla/5.0 (PlayStation; PlayStation 4/12.00) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.4 Safari/605.1.15"}
        };
        for (int attempt = 0; attempt < 2; attempt++) {
            boolean bot = false;
            for (String[] cl : list) {
                String tag = cl[0].toLowerCase();
                if (!clients.contains(tag) && !(tag.equals("tv_embed") && clients.contains("tv_embed"))) { Log.add("YT " + cl[0] + " skipped (off in settings)"); continue; }
                try {
                    String out; String[][] hd = new String[][]{{"Content-Type", "application/json"}};
                    if (cl[0].equals("VISIONOS")) {
                        String v = visitor.length() > 0 ? visitor : mintVisitor();
                        String ctx = "{\"context\":{\"client\":{" + VOS_CLIENT + (v.length() > 0 ? ",\"visitorData\":\"" + v + "\"" : "") + "}},\"videoId\":\"" + vid + "\",\"contentCheckOk\":true,\"racyCheckOk\":true}";
                        out = http("https://www.youtube.com/youtubei/v1/player?prettyPrint=false", ctx, cl[2], vosHeaders(v));
                    } else {
                        out = http("https://www.youtube.com/youtubei/v1/player?prettyPrint=false", cl[1].replace("%V", vid), cl[2], hd);
                    }
                    JSONObject d = new JSONObject(out);
                    Pick p = pickAudio(d);
                    if (p.url.length() > 0) {
                        String bad = deep(p.url, cl[2], p.len);
                        if (bad.length() == 0) { Log.add("YT " + cl[0] + " ok (probed to the last byte)"); return new String[]{p.url, cl[2]}; }
                        Log.add("YT " + cl[0] + " url cut off: " + bad);
                    } else {
                        JSONObject ps = d.optJSONObject("playabilityStatus");
                        String why = ps == null ? "no playabilityStatus" : ps.optString("status") + " " + ps.optString("reason");
                        if (why.toLowerCase().contains("bot")) bot = true;
                        Log.add("YT " + cl[0] + " no stream: " + why);
                    }
                } catch (Exception e) { Log.add("YT " + cl[0] + " error: " + e); }
            }
            if (bot && attempt == 0) { visitor = ""; Log.add("YT bot check: minting a fresh visitor id"); } else break;
        }
        return null;
    }

    static Res youtube(String vid) {
        Res r = new Res();
        if (vid == null || vid.length() < 5) return r;
        String[] s = ytStream(vid);
        if (s != null) { r.url = Proxy.urlFor(s[0], s[1], vid); r.ua = ""; r.src = "YT"; Log.add("YT stream via local proxy"); }
        return r;
    }

    /** Checks on the phone that a stream URL really answers. Returns "" when fine, else the reason. */
    static String validate(String url, String ua) {
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(8000); c.setReadTimeout(10000); c.setInstanceFollowRedirects(true);
            c.setRequestProperty("User-Agent", ua);
            c.setRequestProperty("Range", "bytes=0-1023");
            int code = c.getResponseCode();
            if (code == 200 || code == 206) {
                InputStream in = c.getInputStream(); byte[] b = new byte[512]; int n = in.read(b); in.close();
                return n > 0 ? "" : "empty body";
            }
            return "HTTP " + code;
        } catch (Exception e) { return String.valueOf(e); }
    }

    static Res newpipe(String vid) {
        Res r = new Res();
        if (vid == null || vid.length() < 5) return r;
        if (android.os.Build.VERSION.SDK_INT < 33) { Log.add("NewPipe skipped: needs Android 13 (API 33), this device is API " + android.os.Build.VERSION.SDK_INT); return r; }
        try {
            java.util.List<String> urls = Np.audioUrls(vid);
            Log.add("NewPipe listed " + urls.size() + " audio streams");
            String[] uas = new String[]{
                "com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)",
                "com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip",
                "com.google.android.youtube/19.44.38 (Linux; U; Android 14) gzip",
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:128.0) Gecko/20100101 Firefox/128.0"};
            String last = "";
            int tries = 0;
            for (String u : urls) {
                if (tries++ >= 3) break;
                String first = u.contains("c=IOS") ? uas[0] : u.contains("c=ANDROID_VR") ? uas[1] : u.contains("c=ANDROID") ? uas[2] : uas[3];
                java.util.List<String> order = new java.util.ArrayList<String>();
                order.add(first); for (String x : uas) if (!x.equals(first)) order.add(x);
                for (String ua : order) {
                    last = validate(u, ua);
                    if (last.length() == 0) last = deep(u, ua, 0);
                    if (last.length() == 0) { r.url = Proxy.urlFor(u, ua, vid); r.ua = ""; r.src = "YT"; Log.add("NewPipe stream ok, via local proxy"); return r; }
                }
            }
            Log.add("NewPipe streams rejected: " + last);
        } catch (Throwable e) { Log.add("NewPipe failed: " + e); }
        return r;
    }

    static volatile String order = "yt,audius,deezer";
    static volatile boolean offline = false;

    static String norm(String s) { return s == null ? "" : s.toLowerCase().replaceAll("[^\\p{L}\\p{N} ]", " ").replaceAll("\\s+", " ").trim(); }

    static boolean similar(String a, String b) {
        a = norm(a); b = norm(b);
        if (a.length() == 0 || b.length() == 0) return false;
        return a.contains(b) || b.contains(a);
    }

    static Res audius(String title, String artist, double dur) {
        Res r = new Res();
        try {
            String q = URLEncoder.encode(title + " " + artist, "UTF-8");
            String out = http("https://api.audius.co/v1/tracks/search?limit=8&app_name=djhwaity&query=" + q, null, "DJHwaity", null);
            JSONArray a = new JSONObject(out).getJSONArray("data");
            for (int i = 0; i < a.length(); i++) {
                JSONObject t = a.getJSONObject(i);
                boolean tOk = similar(t.optString("title"), title);
                boolean aOk = similar(t.getJSONObject("user").optString("name"), artist) || similar(t.optString("title"), artist);
                double d = t.optDouble("duration", 0);
                if (tOk && aOk && (dur <= 0 || Math.abs(d - dur) < 20)) {
                    r.url = "https://api.audius.co/v1/tracks/" + t.getString("id") + "/stream?app_name=djhwaity";
                    r.ua = "DJHwaity"; r.src = "Audius";
                    return r;
                }
            }
            Log.add("Audius: no close match");
        } catch (Exception e) { Log.add("Audius failed: " + e); }
        return r;
    }

    /** Last honest resort before a 30-second preview: another full track by the same artist on Audius. */
    static Res audiusArtist(String artist) {
        Res r = new Res();
        try {
            String a = artist == null ? "" : artist;
            int cut = a.indexOf(',');
            if (cut > 0) a = a.substring(0, cut);
            cut = a.indexOf(" & ");
            if (cut > 0) a = a.substring(0, cut);
            cut = a.toLowerCase().indexOf(" feat");
            if (cut > 0) a = a.substring(0, cut);
            a = a.trim();
            if (a.length() < 2) return r;
            String q = URLEncoder.encode(a, "UTF-8");
            String out = http("https://api.audius.co/v1/tracks/search?limit=10&app_name=djhwaity&query=" + q, null, "DJHwaity", null);
            JSONArray arr = new JSONObject(out).getJSONArray("data");
            for (int i = 0; i < arr.length(); i++) {
                JSONObject t = arr.getJSONObject(i);
                String un = t.getJSONObject("user").optString("name");
                double d = t.optDouble("duration", 0);
                boolean mine = similar(un, a) || similar(t.optString("title"), a) || norm(t.optString("title")).contains(norm(a));
                if (mine && d >= 60) {
                    r.url = "https://api.audius.co/v1/tracks/" + t.getString("id") + "/stream?app_name=djhwaity";
                    r.ua = "DJHwaity"; r.src = "Audius";
                    r.sub = t.optString("title"); r.subA = un;
                    Log.add("Audius: playing another track by " + a + " - " + r.sub);
                    return r;
                }
            }
            Log.add("Audius: nothing else by " + a);
        } catch (Exception e) { Log.add("Audius artist search failed: " + e); }
        return r;
    }

    static Res deezer(String title, String artist) {
        Res r = new Res();
        try {
            String q = URLEncoder.encode(title + " " + artist, "UTF-8");
            String out = http("https://api.deezer.com/search?limit=5&q=" + q, null, "DJHwaity", null);
            JSONArray a = new JSONObject(out).getJSONArray("data");
            for (int i = 0; i < a.length(); i++) {
                JSONObject t = a.getJSONObject(i);
                if (similar(t.optString("title"), title) && t.optString("preview").length() > 0) {
                    r.url = t.getString("preview"); r.ua = "DJHwaity"; r.src = "30s";
                    return r;
                }
            }
            Log.add("Deezer: no match");
        } catch (Exception e) { Log.add("Deezer failed: " + e); }
        return r;
    }

    /** Full resolution chain for a queue item. */
    static Res resolve(JSONObject t) {
        String url = t.optString("url", "");
        if (url.length() > 0) {
            Res r = new Res(); r.url = url; r.ua = "DJHwaity"; r.src = t.optString("src", "");
            return r;
        }
        String title = t.optString("title"), artist = t.optString("artist");
        Log.add("Resolving: " + title + " - " + artist + " (vid " + t.optString("vid") + ")");
        if (offline) { Res o = new Res(); o.err = "Offline mode is on and this song is not downloaded."; Log.add(o.err); return o; }
        Res r = new Res();
        for (String p : order.split(",")) {
            p = p.trim();
            if (p.equals("yt")) {
                r = youtube(t.optString("vid"));
                if (r.url.length() == 0) r = newpipe(t.optString("vid"));
            } else if (p.equals("audius")) {
                r = audius(title, artist, t.optDouble("dur", 0));
                if (r.url.length() > 0) Log.add("Using Audius");
                else r = audiusArtist(artist);
            } else if (p.equals("deezer")) {
                r = deezer(title, artist);
                if (r.url.length() > 0) Log.add("Using Deezer 30s preview");
            }
            if (r.url.length() > 0) return r;
        }
        r = new Res();
        r.err = "No source could play this song. See Log.";
        return r;
    }
}
