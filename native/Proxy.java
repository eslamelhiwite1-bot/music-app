package app.music.player;

import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URL;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Tiny loopback HTTP server. The player talks to it; it fetches the real stream in ranged chunks with the right headers. */
public class Proxy {
    static class Entry { String url, ua, mime = "audio/mp4"; long total = -1; }
    static final Map<String, Entry> map = new ConcurrentHashMap<String, Entry>();
    static ServerSocket server;
    static int counter = 0;
    static final int CHUNK = 1024 * 1024;

    static synchronized String urlFor(String real, String ua) {
        try {
            if (server == null) {
                server = new ServerSocket(0, 50, InetAddress.getByName("127.0.0.1"));
                Thread t = new Thread(new Runnable() { public void run() {
                    while (true) {
                        try {
                            final Socket s = server.accept();
                            new Thread(new Runnable() { public void run() { handle(s); } }).start();
                        } catch (Exception e) { Log.add("Proxy accept: " + e); }
                    }
                } });
                t.setDaemon(true); t.start();
                Log.add("Proxy listening on " + server.getLocalPort());
            }
        } catch (Exception e) { Log.add("Proxy start failed: " + e); return real; }
        String k = "t" + (++counter);
        Entry en = new Entry(); en.url = real; en.ua = ua;
        map.put(k, en);
        if (map.size() > 40) map.remove("t" + (counter - 40));
        return "http://127.0.0.1:" + server.getLocalPort() + "/" + k;
    }

    static HttpURLConnection open(Entry en, long a, long b, boolean asParam) throws Exception {
        String u = en.url;
        if (asParam) u = u + (u.contains("?") ? "&" : "?") + "range=" + a + "-" + b;
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
        c.setConnectTimeout(10000); c.setReadTimeout(15000); c.setInstanceFollowRedirects(true);
        c.setRequestProperty("User-Agent", en.ua);
        if (!asParam) c.setRequestProperty("Range", "bytes=" + a + "-" + b);
        return c;
    }

    /** Fetches [a,b] and returns an open connection with a good status, or throws. Learns total length. */
    static HttpURLConnection fetch(Entry en, long a, long b) throws Exception {
        String why = "";
        for (int mode = 0; mode < 2; mode++) {
            HttpURLConnection c = open(en, a, b, mode == 1);
            int code = c.getResponseCode();
            if (code == 200 || code == 206) {
                String ct = c.getContentType(); if (ct != null && ct.startsWith("audio")) en.mime = ct;
                String cr = c.getHeaderField("Content-Range");
                if (cr != null && cr.contains("/")) { try { en.total = Long.parseLong(cr.substring(cr.indexOf('/') + 1).trim()); } catch (Exception e) { } }
                else if (code == 200 && a == 0 && c.getContentLengthLong() > 0) en.total = c.getContentLengthLong();
                if (code == 200 && a > 0 && mode == 0) { why = "range ignored"; c.disconnect(); continue; }
                return c;
            }
            why = "HTTP " + code;
            c.disconnect();
        }
        throw new Exception(why);
    }

    static void handle(Socket s) {
        try {
            s.setSoTimeout(30000);
            InputStream in = s.getInputStream();
            StringBuilder sb = new StringBuilder(); int ch, last = 0;
            while ((ch = in.read()) >= 0) { sb.append((char) ch); if (sb.length() > 8192) break; if (sb.toString().endsWith("\r\n\r\n")) break; }
            String[] lines = sb.toString().split("\r\n");
            String path = lines[0].split(" ")[1]; String key = path.substring(1);
            Entry en = map.get(key);
            OutputStream out = s.getOutputStream();
            if (en == null) { out.write("HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".getBytes()); out.close(); s.close(); return; }
            long a = 0, b = -1; boolean ranged = false;
            for (String l : lines) {
                if (l.toLowerCase().startsWith("range:")) {
                    String v = l.substring(6).trim().replace("bytes=", "");
                    String[] p = v.split("-", -1); ranged = true;
                    try { a = Long.parseLong(p[0]); } catch (Exception e) { a = 0; }
                    if (p.length > 1 && p[1].length() > 0) { try { b = Long.parseLong(p[1]); } catch (Exception e) { } }
                }
            }
            if (en.total < 0) { HttpURLConnection c0 = fetch(en, 0, 1023); c0.getInputStream().close(); c0.disconnect(); }
            long total = en.total;
            if (total > 0 && (b < 0 || b >= total)) b = total - 1;
            if (total > 0 && a >= total) { out.write(("HTTP/1.1 416 Range Not Satisfiable\r\nContent-Range: bytes */" + total + "\r\nContent-Length: 0\r\nConnection: close\r\n\r\n").getBytes()); out.close(); s.close(); return; }
            StringBuilder h = new StringBuilder();
            h.append(ranged ? "HTTP/1.1 206 Partial Content\r\n" : "HTTP/1.1 200 OK\r\n");
            h.append("Content-Type: ").append(en.mime).append("\r\nAccept-Ranges: bytes\r\n");
            if (total > 0) {
                h.append("Content-Length: ").append(b - a + 1).append("\r\n");
                if (ranged) h.append("Content-Range: bytes ").append(a).append("-").append(b).append("/").append(total).append("\r\n");
            }
            h.append("Connection: close\r\n\r\n");
            out.write(h.toString().getBytes()); out.flush();
            long pos = a;
            byte[] buf = new byte[16384];
            while (b < 0 || pos <= b) {
                long end = b < 0 ? pos + CHUNK - 1 : Math.min(b, pos + CHUNK - 1);
                HttpURLConnection c;
                try { c = fetch(en, pos, end); }
                catch (Exception e) { Log.add("Proxy chunk " + pos + " failed: " + e); break; }
                InputStream cin = c.getInputStream(); int n; long got = 0;
                while ((n = cin.read(buf)) > 0) { out.write(buf, 0, n); pos += n; got += n; }
                cin.close(); c.disconnect();
                if (got == 0) break;
            }
            out.flush(); out.close(); s.close();
        } catch (Exception e) {
            try { s.close(); } catch (Exception x) { }
        }
    }
}
