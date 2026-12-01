package app.music.player;

import org.schabi.newpipe.extractor.NewPipe;
import org.schabi.newpipe.extractor.downloader.Downloader;
import org.schabi.newpipe.extractor.downloader.Request;
import org.schabi.newpipe.extractor.downloader.Response;
import org.schabi.newpipe.extractor.localization.Localization;
import org.schabi.newpipe.extractor.stream.AudioStream;
import org.schabi.newpipe.extractor.stream.StreamInfo;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** On-device YouTube extraction with NewPipeExtractor (same library family Mochy uses). */
public class Np {
    static boolean inited = false;

    static class Dl extends Downloader {
        @Override public Response execute(Request req) throws java.io.IOException {
            HttpURLConnection c = (HttpURLConnection) new URL(req.url()).openConnection();
            c.setConnectTimeout(12000); c.setReadTimeout(20000); c.setInstanceFollowRedirects(true);
            c.setRequestMethod(req.httpMethod());
            c.setRequestProperty("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:128.0) Gecko/20100101 Firefox/128.0");
            for (Map.Entry<String, List<String>> e : req.headers().entrySet()) {
                boolean first = true;
                for (String v : e.getValue()) { if (first) c.setRequestProperty(e.getKey(), v); else c.addRequestProperty(e.getKey(), v); first = false; }
            }
            byte[] data = req.dataToSend();
            if (data != null) {
                c.setDoOutput(true);
                OutputStream os = c.getOutputStream(); os.write(data); os.close();
            }
            int code = c.getResponseCode();
            InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            if (in != null) { byte[] buf = new byte[16384]; int n; while ((n = in.read(buf)) > 0) bo.write(buf, 0, n); }
            String body = bo.toString("UTF-8");
            return new Response(code, c.getResponseMessage(), c.getHeaderFields() == null ? new java.util.HashMap<String, List<String>>() : stripNull(c.getHeaderFields()), body, c.getURL().toString());
        }
    }

    static Map<String, List<String>> stripNull(Map<String, List<String>> m) {
        Map<String, List<String>> o = new java.util.HashMap<String, List<String>>();
        for (Map.Entry<String, List<String>> e : m.entrySet()) if (e.getKey() != null) o.put(e.getKey(), e.getValue());
        return o;
    }

    /** Returns candidate audio URLs, best first (m4a first, then others by bitrate). Throws on failure. */
    static List<String> audioUrls(String vid) throws Exception {
        if (!inited) { NewPipe.init(new Dl(), new Localization("en", "US")); inited = true; }
        StreamInfo si = StreamInfo.getInfo("https://www.youtube.com/watch?v=" + vid);
        List<AudioStream> as = new ArrayList<AudioStream>(si.getAudioStreams());
        java.util.Collections.sort(as, new java.util.Comparator<AudioStream>() {
            public int compare(AudioStream a, AudioStream b) {
                int ma = a.getFormat() != null && a.getFormat().getSuffix().equals("m4a") ? 1 : 0;
                int mb = b.getFormat() != null && b.getFormat().getSuffix().equals("m4a") ? 1 : 0;
                if (ma != mb) return mb - ma;
                return b.getAverageBitrate() - a.getAverageBitrate();
            }
        });
        List<String> out = new ArrayList<String>();
        for (AudioStream a : as) { if (a.isUrl() && a.getContent() != null && a.getContent().length() > 0) out.add(a.getContent()); }
        if (out.isEmpty()) throw new Exception("no audio streams (" + as.size() + " listed)");
        return out;
    }
}
