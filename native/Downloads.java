package app.music.player;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class Downloads {
    static final Map<String, Integer> progress = new ConcurrentHashMap<String, Integer>();

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("dl", Context.MODE_PRIVATE); }

    static int maxSongs(Context c) { return c.getSharedPreferences("lim", Context.MODE_PRIVATE).getInt("songs", 200); }
    static int maxMb(Context c) { return c.getSharedPreferences("lim", Context.MODE_PRIVATE).getInt("mb", 2048); }
    static void setLimits(Context c, int songs, int mb) { c.getSharedPreferences("lim", Context.MODE_PRIVATE).edit().putInt("songs", songs).putInt("mb", mb).apply(); }

    /** returns ok, busy, have, limit_songs or limit_storage */
    static String start(final Context c, final String id, final String url, final String meta) {
        if (progress.containsKey(id)) return "busy";
        if (prefs(c).contains(id)) return "have";
        if (prefs(c).getAll().size() + progress.size() >= maxSongs(c)) return "limit_songs";
        if (totalBytes(c) >= maxMb(c) * 1024L * 1024L) return "limit_storage";
        progress.put(id, 0);
        new Thread(new Runnable() { public void run() {
            File dir = c.getExternalFilesDir("music");
            if (dir == null) dir = new File(c.getFilesDir(), "music");
            dir.mkdirs();
            File out = new File(dir, id.replaceAll("[^A-Za-z0-9_-]", "_") + ".audio");
            try {
                String dlUrl = url, ua = "Mozilla/5.0 (Linux; Android 13) DJHwaity";
                if (url == null || url.length() == 0) {
                    Resolver.Res rr = Resolver.resolve(new JSONObject(meta));
                    if (rr.url.length() == 0) throw new Exception("nosrc");
                    if (rr.src.equals("30s")) throw new Exception("preview");
                    dlUrl = rr.url; if (rr.ua.length() > 0) ua = rr.ua;
                }
                HttpURLConnection con = (HttpURLConnection) new URL(dlUrl).openConnection();
                con.setConnectTimeout(12000); con.setReadTimeout(20000); con.setInstanceFollowRedirects(true);
                con.setRequestProperty("User-Agent", ua);
                int total = con.getContentLength();
                InputStream in = con.getInputStream();
                FileOutputStream fo = new FileOutputStream(out);
                byte[] buf = new byte[16384]; int n; long got = 0;
                while ((n = in.read(buf)) > 0) {
                    fo.write(buf, 0, n); got += n;
                    if (total > 0) progress.put(id, (int) (got * 100 / total));
                }
                fo.close(); in.close();
                if (got < 1000) throw new Exception("empty");
                JSONObject m = new JSONObject(meta);
                m.put("path", out.getAbsolutePath()); m.put("bytes", got);
                prefs(c).edit().putString(id, m.toString()).apply();
            } catch (Exception e) {
                out.delete();
            }
            progress.remove(id);
        } }).start();
        return "ok";
    }

    /** Copies a song that lives on the phone into the app's own store, so it survives the original going away. */
    static String keep(final Context c, final String id, final String url, final String meta) {
        if (progress.containsKey(id)) return "busy";
        if (prefs(c).contains(id)) return "have";
        if (prefs(c).getAll().size() + progress.size() >= maxSongs(c)) return "limit_songs";
        if (totalBytes(c) >= maxMb(c) * 1024L * 1024L) return "limit_storage";
        progress.put(id, 0);
        new Thread(new Runnable() { public void run() {
            File dir = c.getExternalFilesDir("music");
            if (dir == null) dir = new File(c.getFilesDir(), "music");
            dir.mkdirs();
            File out = new File(dir, id.replaceAll("[^A-Za-z0-9_-]", "_") + ".audio");
            try {
                android.net.Uri u = android.net.Uri.parse(url);
                InputStream in = c.getContentResolver().openInputStream(u);
                if (in == null) throw new Exception("noaccess");
                long total = -1;
                try { android.database.Cursor cur = c.getContentResolver().query(u, null, null, null, null);
                      if (cur != null) { if (cur.moveToFirst()) { int i = cur.getColumnIndex(android.provider.OpenableColumns.SIZE); if (i >= 0) total = cur.getLong(i); } cur.close(); } } catch (Exception ig) { }
                FileOutputStream fo = new FileOutputStream(out);
                byte[] buf = new byte[16384]; int n; long got = 0;
                while ((n = in.read(buf)) > 0) { fo.write(buf, 0, n); got += n; if (total > 0) progress.put(id, (int) (got * 100 / total)); }
                fo.close(); in.close();
                if (got < 1000) throw new Exception("empty");
                JSONObject m = new JSONObject(meta);
                m.put("path", out.getAbsolutePath()); m.put("bytes", got); m.remove("missing");
                prefs(c).edit().putString(id, m.toString()).apply();
            } catch (Exception e) {
                out.delete();
            }
            progress.remove(id);
        } }).start();
        return "ok";
    }

    static String list(Context c) {
        JSONArray a = new JSONArray();
        for (Map.Entry<String, ?> e : prefs(c).getAll().entrySet()) {
            try {
                JSONObject m = new JSONObject((String) e.getValue());
                if (!new File(m.optString("path")).exists()) m.put("missing", true);
                a.put(m);
            } catch (Exception x) { }
        }
        return a.toString();
    }

    static String progressJson() {
        JSONObject o = new JSONObject();
        try { for (Map.Entry<String, Integer> e : progress.entrySet()) o.put(e.getKey(), e.getValue()); } catch (Exception e) { }
        return o.toString();
    }

    static void delete(Context c, String id) {
        try {
            String s = prefs(c).getString(id, null);
            if (s != null) new File(new JSONObject(s).optString("path")).delete();
        } catch (Exception e) { }
        prefs(c).edit().remove(id).apply();
    }

    static long totalBytes(Context c) {
        long t = 0;
        for (Map.Entry<String, ?> e : prefs(c).getAll().entrySet()) {
            try { t += new File(new JSONObject((String) e.getValue()).optString("path")).length(); } catch (Exception x) { }
        }
        return t;
    }
}
