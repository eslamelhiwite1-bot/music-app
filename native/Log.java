package app.music.player;

import java.util.ArrayList;
import java.util.List;

/** Small in-memory log shown on the Log screen. */
public class Log {
    static final List<String> lines = new ArrayList<String>();
    static synchronized void add(String s) {
        String t = new java.text.SimpleDateFormat("HH:mm:ss").format(new java.util.Date());
        lines.add(t + "  " + s);
        while (lines.size() > 300) lines.remove(0);
    }
    static synchronized String dump() {
        StringBuilder b = new StringBuilder();
        for (int i = lines.size() - 1; i >= 0; i--) b.append(lines.get(i)).append('\n');
        return b.toString();
    }
    static synchronized void clear() { lines.clear(); }
}
