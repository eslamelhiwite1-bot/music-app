package app.music.player;

import android.content.ContentUris;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.provider.MediaStore;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/** The phone's own music: what the media index knows, read straight from MediaStore. */
public class Local {
    static final Map<String, String> artCache = new HashMap<String, String>();

    /** The cover inside a file, handed to the app as data so the web view can show it. Empty when there is none. */
    static String art(Context c, String albumId) {
        if (albumId == null || albumId.length() == 0) return "";
        if (artCache.containsKey(albumId)) return artCache.get(albumId);
        String out = "";
        InputStream in = null;
        try {
            long id = Long.parseLong(albumId.trim());
            Uri u = ContentUris.withAppendedId(Uri.parse("content://media/external/audio/albumart"), id);
            in = c.getContentResolver().openInputStream(u);
            if (in != null) {
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                byte[] buf = new byte[8192]; int n; int total = 0;
                while ((n = in.read(buf)) > 0) {
                    total += n;
                    if (total > 700000) { bo = null; break; }
                    bo.write(buf, 0, n);
                }
                if (bo != null) {
                    byte[] b = bo.toByteArray();
                    if (b.length > 100) {
                        String mime = "image/jpeg";
                        if ((b[0] & 0xFF) == 0x89 && b[1] == 'P') mime = "image/png";
                        out = "data:" + mime + ";base64," + android.util.Base64.encodeToString(b, android.util.Base64.NO_WRAP);
                    }
                }
            }
        } catch (Throwable t) {
            out = "";
        } finally {
            try { if (in != null) in.close(); } catch (Exception e) { }
        }
        if (artCache.size() > 200) artCache.clear();
        artCache.put(albumId, out);
        return out;
    }

    /** All music files on the phone as the app's track shape, or an {"error":...} entry. */
    static String list(Context c) {
        JSONArray out = new JSONArray();
        String[] proj = new String[]{
                MediaStore.Audio.Media._ID,
                MediaStore.Audio.Media.TITLE,
                MediaStore.Audio.Media.ARTIST,
                MediaStore.Audio.Media.ALBUM,
                MediaStore.Audio.Media.DURATION,
                MediaStore.Audio.Media.ALBUM_ID
        };
        Cursor cur = null;
        try {
            cur = c.getContentResolver().query(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, proj,
                    MediaStore.Audio.Media.IS_MUSIC + " != 0", null,
                    MediaStore.Audio.Media.TITLE + " COLLATE NOCASE ASC");
            if (cur != null) {
                while (cur.moveToNext() && out.length() < 3000) {
                    long id = cur.getLong(0);
                    String title = cur.getString(1);
                    String artist = cur.getString(2);
                    String album = cur.getString(3);
                    long dur = cur.getLong(4);
                    long albId = cur.getLong(5);
                    if (title == null || title.trim().length() == 0) continue;
                    Uri uri = ContentUris.withAppendedId(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, id);
                    Uri art = ContentUris.withAppendedId(Uri.parse("content://media/external/audio/albumart"), albId);
                    JSONObject o = new JSONObject();
                    o.put("id", "loc-" + id);
                    o.put("title", title.trim());
                    o.put("artist", artist == null || artist.equals("<unknown>") ? "" : artist);
                    o.put("album", album == null ? "" : album);
                    o.put("dur", (int) (dur / 1000));
                    o.put("url", uri.toString());
                    o.put("art", albId > 0 ? "dev:" + albId : "");
                    o.put("vid", "");
                    o.put("src", "DEVICE");
                    o.put("full", true);
                    o.put("local", 1);
                    out.put(o);
                }
            }
        } catch (Throwable t) {
            try { JSONObject e = new JSONObject(); e.put("error", String.valueOf(t)); out.put(e); } catch (Exception ig) { }
        } finally {
            if (cur != null) cur.close();
        }
        return out.toString();
    }
}
