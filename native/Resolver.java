package app.music.player;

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
    public static class Res {
        public String url = "";
        public String ua = "";
        public String src = "";
        public String err = "";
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

    static String pickAudio(JSONObject d) {
        try {
            JSONObject sd = d.optJSONObject("streamingData");
            if (sd == null) return "";
            JSONArray f = sd.optJSONArray("adaptiveFormats");
            if (f == null) return "";
            String best = ""; int bestBr = -1; String bestAny = ""; int bestAnyBr = -1;
            for (int i = 0; i < f.length(); i++) {
                JSONObject x = f.getJSONObject(i);
                String mt = x.optString("mimeType");
                if (!mt.startsWith("audio") || !x.has("url")) continue;
                int br = x.optInt("bitrate");
                if (mt.contains("mp4") && br > bestBr) { bestBr = br; best = x.getString("url"); }
                if (br > bestAnyBr) { bestAnyBr = br; bestAny = x.getString("url"); }
            }
            return best.length() > 0 ? best : bestAny;
        } catch (Exception e) { return ""; }
    }

    static Res youtube(String vid) {
        Res r = new Res();
        if (vid == null || vid.length() < 5) return r;
        String[][] clients = new String[][]{
            {"{\"context\":{\"client\":{\"clientName\":\"ANDROID_VR\",\"clientVersion\":\"1.60.19\",\"deviceMake\":\"Oculus\",\"deviceModel\":\"Quest 3\",\"androidSdkVersion\":32,\"osName\":\"Android\",\"osVersion\":\"12L\",\"hl\":\"en\"}},\"videoId\":\"%V\",\"contentCheckOk\":true,\"racyCheckOk\":true}",
             "com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip"},
            {"{\"context\":{\"client\":{\"clientName\":\"IOS\",\"clientVersion\":\"20.10.4\",\"deviceMake\":\"Apple\",\"deviceModel\":\"iPhone16,2\",\"osName\":\"iPhone\",\"osVersion\":\"18.3.2.22D82\",\"hl\":\"en\"}},\"videoId\":\"%V\",\"contentCheckOk\":true,\"racyCheckOk\":true}",
             "com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)"},
            {"{\"context\":{\"client\":{\"clientName\":\"TVHTML5_SIMPLY_EMBEDDED_PLAYER\",\"clientVersion\":\"2.0\",\"hl\":\"en\"},\"thirdParty\":{\"embedUrl\":\"https://www.youtube.com/\"}},\"videoId\":\"%V\",\"contentCheckOk\":true,\"racyCheckOk\":true}",
             "Mozilla/5.0 (PlayStation; PlayStation 4/12.00) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.4 Safari/605.1.15"}
        };
        for (String[] cl : clients) {
            try {
                String out = http("https://www.youtube.com/youtubei/v1/player?prettyPrint=false", cl[0].replace("%V", vid), cl[1],
                        new String[][]{{"Content-Type", "application/json"}});
                JSONObject d = new JSONObject(out);
                String u = pickAudio(d);
                String cn = cl[0].contains("ANDROID_VR") ? "ANDROID_VR" : cl[0].contains("\"IOS\"") ? "IOS" : "TV_EMBED";
                if (u.length() > 0) {
                    String bad = validate(u, cl[1]);
                    if (bad.length() == 0) { r.url = Proxy.urlFor(u, cl[1]); r.ua = ""; r.src = "YT"; Log.add("YT " + cn + " ok, via local proxy"); return r; }
                    Log.add("YT " + cn + " url rejected: " + bad);
                } else {
                    JSONObject ps = d.optJSONObject("playabilityStatus");
                    Log.add("YT " + cn + " no stream: " + (ps == null ? "no playabilityStatus" : ps.optString("status") + " " + ps.optString("reason")));
                }
            } catch (Exception e) { Log.add("YT client error: " + e); }
        }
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
                    if (last.length() == 0) { r.url = Proxy.urlFor(u, ua); r.ua = ""; r.src = "YT"; Log.add("NewPipe stream ok, via local proxy"); return r; }
                }
            }
            Log.add("NewPipe streams rejected: " + last);
        } catch (Throwable e) { Log.add("NewPipe failed: " + e); }
        return r;
    }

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
        Res r = newpipe(t.optString("vid"));
        if (r.url.length() > 0) return r;
        r = youtube(t.optString("vid"));
        if (r.url.length() > 0) return r;
        r = audius(title, artist, t.optDouble("dur", 0));
        if (r.url.length() > 0) { Log.add("Using Audius (YouTube failed)"); return r; }
        r = deezer(title, artist);
        if (r.url.length() > 0) { Log.add("Using Deezer 30s preview (YouTube failed)"); return r; }
        r.err = "No source could play this song. See Log.";
        return r;
    }
}
