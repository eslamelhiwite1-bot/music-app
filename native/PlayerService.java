package app.music.player;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.drawable.Icon;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaMetadata;
import android.media.audiofx.BassBoost;
import android.media.audiofx.Equalizer;
import android.media.audiofx.LoudnessEnhancer;
import android.media.audiofx.PresetReverb;
import android.media.audiofx.Virtualizer;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;

import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.datasource.cache.CacheDataSource;
import androidx.media3.datasource.cache.NoOpCacheEvictor;
import androidx.media3.datasource.cache.SimpleCache;
import androidx.media3.database.StandaloneDatabaseProvider;
import androidx.media3.exoplayer.DefaultLoadControl;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.source.ProgressiveMediaSource;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Random;

public class PlayerService extends Service {
    static PlayerService inst;
    static String pendingQueue;
    static int pendingStart;
    static boolean pendingPlay;

    static final String CH = "djh_play";
    static final String A_TOGGLE = "app.music.player.TOGGLE";
    static final String A_NEXT = "app.music.player.NEXT";
    static final String A_PREV = "app.music.player.PREV";
    static final String A_STOP = "app.music.player.STOP";

    final Handler h = new Handler(Looper.getMainLooper());
    ExoPlayer player;
    SimpleCache cache;
    MediaSession session;
    AudioManager am;
    AudioFocusRequest focusReq;
    PowerManager.WakeLock wl;

    JSONArray q = new JSONArray();
    volatile String qJsonCache = "[]";
    int idx = -1;
    boolean shuffle = false;
    int repeat = 0; // 0 off, 1 all, 2 one
    boolean prepared = false;
    boolean wantPlay = false;
    boolean buffering = false;
    boolean fgStarted = false;
    ArrayList<Integer> history = new ArrayList<>();
    final Random rnd = new Random();

    // cached state (read from other threads)
    volatile int cPos = 0, cDur = 0, cIdx = -1;
    volatile boolean cPlaying = false, cBuffering = false;
    volatile long sleepAt = 0;

    // effects
    Equalizer eq; BassBoost bass; Virtualizer virt; PresetReverb rev; LoudnessEnhancer loud;
    float vol = 1f, pan = 0f, speed = 1f;
    int fadeMs = 0;
    Bitmap artBmp;
    String artFor = "";

    final Runnable tick = new Runnable() {
        public void run() {
            try {
                if (player != null && prepared) {
                    cPos = (int) Math.max(0, player.getCurrentPosition());
                    long dd = player.getDuration();
                    if (dd > 0 && dd != C.TIME_UNSET) cDur = (int) dd;
                    if (fadeMs > 0) applyVolume();
                }
                if (sleepAt > 0 && System.currentTimeMillis() >= sleepAt) {
                    sleepAt = 0;
                    doPause();
                }
            } catch (Exception e) { }
            h.postDelayed(this, 250);
        }
    };

    final BroadcastReceiver noisy = new BroadcastReceiver() {
        public void onReceive(Context c, Intent i) { doPause(); }
    };

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public void onCreate() {
        super.onCreate();
        inst = this;
        am = (AudioManager) getSystemService(AUDIO_SERVICE);
        NotificationChannel ch = new NotificationChannel(CH, "Playback", NotificationManager.IMPORTANCE_LOW);
        ch.setShowBadge(false);
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(ch);
        session = new MediaSession(this, "DJHwaity");
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { doPlay(); }
            @Override public void onPause() { doPause(); }
            @Override public void onSkipToNext() { doNext(false); }
            @Override public void onSkipToPrevious() { doPrev(); }
            @Override public void onSeekTo(long p) { doSeek((int) p); }
            @Override public void onStop() { doPause(); }
        });
        session.setFlags(MediaSession.FLAG_HANDLES_MEDIA_BUTTONS | MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS);
        session.setActive(true);
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "djhwaity:play");
        registerReceiver(noisy, new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY));
        newPlayer();
        loadFx();
        h.post(tick);
    }

    void newPlayer() {
        if (player != null) return;
        try {
            java.io.File dir = new java.io.File(getFilesDir(), "media_cache");
            if (!dir.exists()) dir.mkdirs();
            cache = new SimpleCache(dir, new NoOpCacheEvictor(), new StandaloneDatabaseProvider(this));
        } catch (Throwable t) { cache = null; Log.add("Offline cache off: " + t); }
        player = new ExoPlayer.Builder(this)
                .setLoadControl(new DefaultLoadControl.Builder()
                        .setBufferDurationsMs(20000, 90000, 1200, 2500)
                        .build())
                .build();
        player.setAudioAttributes(new androidx.media3.common.AudioAttributes.Builder()
                .setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MUSIC).build(), false);
        player.setHandleAudioBecomingNoisy(true);
        player.setWakeMode(C.WAKE_MODE_NETWORK);
        try { player.setAudioSessionId(androidx.media3.common.util.Util.generateAudioSessionIdV21(this)); } catch (Throwable t) { }
        player.addListener(new Player.Listener() {
            @Override public void onPlaybackStateChanged(int st) {
                if (st == Player.STATE_READY) {
                    prepared = true; buffering = false; cBuffering = false;
                    long d = player.getDuration();
                    if (d > 0 && d != C.TIME_UNSET) cDur = (int) d;
                    if (resumeAt > 0) { try { player.seekTo(resumeAt); cPos = resumeAt; } catch (Exception e) { } resumeAt = 0; }
                    loadFx();
                    applyVolume(); applySpeed();
                    if (wantPlay) startPlayback();
                    updateAll();
                } else if (st == Player.STATE_BUFFERING) {
                    buffering = true; cBuffering = true; updateAll();
                } else if (st == Player.STATE_ENDED) {
                    doNext(true);
                }
            }
            @Override public void onIsPlayingChanged(boolean p) {
                cPlaying = p;
                try {
                    if (p) { if (!wl.isHeld()) wl.acquire(6 * 60 * 60 * 1000L); }
                    else if (wl.isHeld()) wl.release();
                } catch (Exception e) { }
                updateAll();
            }
            @Override public void onPlayerError(PlaybackException e) {
                if (prepared && cPos > 1000 && resumeTries < 3) {
                    resumeTries++; resumeAt = cPos;
                    Log.add("Stream broke at " + cPos + " ms, resuming, try " + resumeTries);
                    prepared = false; wantPlay = true; loadCurrent();
                    return;
                }
                prepared = false; buffering = false; cBuffering = false; cPlaying = false;
                cErr = "Playback error from " + cSrc + ". Tap play to retry.";
                Log.add(cErr + " :: " + e.getMessage());
                updateAll();
            }
        });
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (!fgStarted) {
            startFg(buildNotif());
        }
        String a = intent == null ? null : intent.getAction();
        if (A_TOGGLE.equals(a)) { if (cPlaying) doPause(); else doPlay(); }
        else if (A_NEXT.equals(a)) doNext(false);
        else if (A_PREV.equals(a)) doPrev();
        else if (A_STOP.equals(a)) { doPause(); stopFg(); }
        if (pendingQueue != null) {
            String pq = pendingQueue; pendingQueue = null;
            setQueueInternal(pq, pendingStart, pendingPlay);
        }
        return START_STICKY;
    }

    void startFg(Notification n) {
        try {
            if (Build.VERSION.SDK_INT >= 29)
                startForeground(7, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            else startForeground(7, n);
            fgStarted = true;
        } catch (Exception e) { }
    }

    void stopFg() {
        try { stopForeground(true); } catch (Exception e) { }
        try { ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).cancel(7); } catch (Exception e) { }
        fgStarted = false;
    }

    // ---------- queue / transport (always on main thread) ----------
    void setQueueInternal(String json, int start, boolean play) {
        try { q = new JSONArray(json); qJsonCache = json; } catch (Exception e) { q = new JSONArray(); qJsonCache = "[]"; }
        history.clear();
        if (q.length() == 0) return;
        idx = Math.max(0, Math.min(start, q.length() - 1));
        wantPlay = play;
        loadCurrent();
    }

    JSONObject cur() { try { return q.getJSONObject(idx); } catch (Exception e) { return null; } }

    int loadToken = 0;
    String curSrc = "";
    volatile String cSrc = "";
    /** Title/artist of a substitute track when the exact song was not found (Audius artist fallback). */
    volatile String cSub = "", cSubA = "";
    volatile String cErr = "";
    int resumeTries = 0, resumeAt = 0;

    void loadCurrent() {
        final JSONObject t = cur();
        if (t == null) return;
        if (cIdx != idx) { resumeTries = 0; resumeAt = 0; }
        cIdx = idx;
        prepared = false; buffering = true; cBuffering = true; cPos = 0; cDur = 0; cSrc = ""; cErr = ""; cSub = ""; cSubA = "";
        final int tok = ++loadToken;
        loadArt(t.optString("art"));
        updateAll();
        String local = t.optString("local", "");
        if (local.length() > 0 && new java.io.File(local).exists()) {
            cSrc = "Offline";
            startSource(local, "", tok);
            return;
        }
        new Thread(new Runnable() { public void run() {
            final Resolver.Res r = Resolver.resolve(t);
            h.post(new Runnable() { public void run() {
                if (tok != loadToken) return;
                if (r.url.length() == 0) {
                    buffering = false; cBuffering = false; cPlaying = false;
                    cErr = r.err.length() > 0 ? r.err : "Could not resolve this song.";
                    Log.add("FAILED: " + t.optString("title"));
                    updateAll();
                    return;
                }
                cSrc = r.src; cSub = r.sub; cSubA = r.subA;
                startSource(r.url, r.ua, tok);
                h.postDelayed(new Runnable() { public void run() {
                    if (tok == loadToken && !prepared && buffering) {
                        buffering = false; cBuffering = false; cPlaying = false;
                        cErr = "Timed out opening the stream from " + cSrc + ". Tap play to retry.";
                        Log.add(cErr);
                        try { if (player != null) player.stop(); } catch (Exception e) { }
                        updateAll();
                    }
                } }, 25000);
            } });
        } }).start();
    }

    void startSource(String src, String ua, int tok) {
        try {
            if (player == null) newPlayer();
            android.net.Uri u = src.startsWith("/")
                    ? android.net.Uri.fromFile(new java.io.File(src))
                    : android.net.Uri.parse(src);
            androidx.media3.datasource.DataSource.Factory df;
            String sch = u == null ? "" : String.valueOf(u.getScheme());
            if (u == null || "file".equals(sch)) {
                // A downloaded track lives on the disk: a file data source, with no HTTP layer and no cache in front of it.
                df = new androidx.media3.datasource.FileDataSource.Factory();
            } else if ("content".equals(sch)) {
                // A song from the phone's own library: the content resolver reads it, no network involved.
                df = new androidx.media3.datasource.DefaultDataSource.Factory(this);
            } else {
                DefaultHttpDataSource.Factory hf = new DefaultHttpDataSource.Factory()
                        .setUserAgent(ua != null && ua.length() > 0 ? ua : "Mozilla/5.0 (Linux; Android 13; Mobile)")
                        .setConnectTimeoutMs(15000)
                        .setReadTimeoutMs(20000)
                        .setAllowCrossProtocolRedirects(true);
                df = hf;
                if (cache != null) {
                    df = new CacheDataSource.Factory().setCache(cache).setUpstreamDataSourceFactory(hf)
                            .setFlags(CacheDataSource.FLAG_IGNORE_CACHE_ON_ERROR);
                }
            }
            ProgressiveMediaSource ms = new ProgressiveMediaSource.Factory(df).createMediaSource(MediaItem.fromUri(u));
            player.setMediaSource(ms);
            player.prepare();
            player.setPlayWhenReady(wantPlay);
        } catch (Throwable e) {
            cErr = "Could not open stream from " + cSrc;
            Log.add("startSource failed: " + e);
            prepared = false; buffering = false; cBuffering = false;
            updateAll();
        }
    }

    boolean focus() {
        if (Build.VERSION.SDK_INT >= 26) {
            if (focusReq == null) {
                focusReq = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                        .setAudioAttributes(new AudioAttributes.Builder()
                                .setUsage(AudioAttributes.USAGE_MEDIA)
                                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
                        .setOnAudioFocusChangeListener(new AudioManager.OnAudioFocusChangeListener() {
                            public void onAudioFocusChange(int c) {
                                if (c == AudioManager.AUDIOFOCUS_LOSS || c == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) doPauseKeepFocus();
                            }
                        }).build();
            }
            return am.requestAudioFocus(focusReq) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
        }
        return true;
    }

    void startPlayback() {
        focus();
        try { if (player != null) player.play(); } catch (Exception e) { }
        cPlaying = true;
        if (!wl.isHeld()) wl.acquire(6 * 60 * 60 * 1000L);
        updateAll();
    }

    void doPlay() {
        if (q.length() == 0) return;
        wantPlay = true;
        if (prepared) startPlayback();
        else if (!buffering) loadCurrent();
        else updateAll();
    }

    void doPauseKeepFocus() {
        wantPlay = false;
        try { if (player != null) player.pause(); } catch (Exception e) { }
        cPlaying = false;
        updateAll();
    }

    void doPause() {
        doPauseKeepFocus();
        if (wl.isHeld()) wl.release();
    }

    int pickNext() {
        int n = q.length();
        if (n == 0) return -1;
        if (repeat == 2) return idx;
        if (shuffle && n > 1) {
            int r; do { r = rnd.nextInt(n); } while (r == idx);
            return r;
        }
        if (idx + 1 < n) return idx + 1;
        return repeat == 1 ? 0 : -2; // -2 = end of queue
    }

    void doNext(boolean auto) {
        int n = auto ? pickNext() : (shuffle && q.length() > 1 ? pickShuffleManual() : (q.length() == 0 ? -1 : (idx + 1) % q.length()));
        if (n == -2) { wantPlay = false; cPlaying = false; idx = 0; history.clear(); loadCurrentPaused(); return; }
        if (n < 0) return;
        history.add(idx);
        idx = n;
        wantPlay = true;
        loadCurrent();
    }

    int pickShuffleManual() { int r; do { r = rnd.nextInt(q.length()); } while (r == idx); return r; }

    void loadCurrentPaused() { wantPlay = false; loadCurrent(); }

    void doPrev() {
        if (q.length() == 0) return;
        if (prepared && cPos > 4000) { doSeek(0); return; }
        if (!history.isEmpty()) idx = history.remove(history.size() - 1);
        else idx = (idx - 1 + q.length()) % q.length();
        wantPlay = true;
        loadCurrent();
    }

    void doSeek(int ms) {
        try { if (player != null && prepared) { player.seekTo(ms); cPos = ms; } } catch (Exception e) { }
        updateAll();
    }

    // ---------- volume, speed, effects ----------
    void applyVolume() {
        try {
            float g = 1f;
            if (fadeMs > 0 && cDur > 0) {
                float fin = Math.min(1f, cPos / (float) fadeMs);
                float fout = Math.min(1f, (cDur - cPos) / (float) fadeMs);
                g = Math.max(0f, Math.min(fin, fout));
            }
            if (player != null) player.setVolume(vol * g);
        } catch (Exception e) { }
    }

    void applySpeed() {
        if (player == null) return;
        try { player.setPlaybackSpeed(speed > 0 ? speed : 1f); } catch (Exception e) { }
    }

    SharedPreferences fx() { return getSharedPreferences("fx", MODE_PRIVATE); }

    void loadFx() {
        int sid = player != null ? player.getAudioSessionId() : 0;
        if (sid <= 0) { eq = null; bass = null; virt = null; rev = null; loud = null; return; }
        try { eq = new Equalizer(0, sid); eq.setEnabled(true); } catch (Throwable e) { eq = null; }
        try { bass = new BassBoost(0, sid); bass.setEnabled(true); } catch (Throwable e) { bass = null; }
        try { virt = new Virtualizer(0, sid); virt.setEnabled(true); } catch (Throwable e) { virt = null; }
        try { rev = new PresetReverb(0, sid); rev.setEnabled(true); } catch (Throwable e) { rev = null; }
        try { loud = new LoudnessEnhancer(sid); loud.setEnabled(true); } catch (Throwable e) { loud = null; }
        SharedPreferences p = fx();
        vol = p.getFloat("vol", 1f); pan = p.getFloat("pan", 0f); fadeMs = p.getInt("fade", 0);
        try {
            if (eq != null) {
                short n = eq.getNumberOfBands();
                for (short b = 0; b < n; b++) eq.setBandLevel(b, (short) p.getInt("eq" + b, 0));
            }
            if (bass != null) bass.setStrength((short) p.getInt("bass", 0));
            if (virt != null) virt.setStrength((short) p.getInt("virt", 0));
            if (rev != null) rev.setPreset((short) p.getInt("rev", 0));
            if (loud != null) loud.setTargetGain(p.getInt("loud", 0));
        } catch (Throwable e) { }
    }

    String fxInfoJson() {
        try {
            JSONObject o = new JSONObject();
            JSONArray bands = new JSONArray();
            if (eq != null) {
                short[] r = eq.getBandLevelRange();
                o.put("min", r[0]); o.put("max", r[1]);
                for (short b = 0; b < eq.getNumberOfBands(); b++) {
                    JSONObject x = new JSONObject();
                    x.put("hz", eq.getCenterFreq(b) / 1000);
                    x.put("level", eq.getBandLevel(b));
                    bands.put(x);
                }
            }
            o.put("bands", bands);
            o.put("bass", bass != null); o.put("virt", virt != null);
            o.put("rev", rev != null); o.put("loud", loud != null);
            SharedPreferences p = fx();
            o.put("bassV", p.getInt("bass", 0)); o.put("virtV", p.getInt("virt", 0));
            o.put("revV", p.getInt("rev", 0)); o.put("loudV", p.getInt("loud", 0));
            o.put("vol", vol); o.put("pan", pan); o.put("fade", fadeMs); o.put("speed", speed);
            return o.toString();
        } catch (Exception e) { return "{}"; }
    }

    void setFx(String key, float v) {
        SharedPreferences.Editor e = fx().edit();
        try {
            if (key.startsWith("eq")) {
                short b = (short) Integer.parseInt(key.substring(2));
                if (eq != null) eq.setBandLevel(b, (short) v);
                e.putInt(key, (int) v);
            } else if (key.equals("bass")) { if (bass != null) bass.setStrength((short) v); e.putInt(key, (int) v); }
            else if (key.equals("virt")) { if (virt != null) virt.setStrength((short) v); e.putInt(key, (int) v); }
            else if (key.equals("rev")) { if (rev != null) rev.setPreset((short) v); e.putInt(key, (int) v); }
            else if (key.equals("loud")) { if (loud != null) loud.setTargetGain((int) v); e.putInt(key, (int) v); }
            else if (key.equals("vol")) { vol = v; e.putFloat(key, v); applyVolume(); }
            else if (key.equals("pan")) { pan = v; e.putFloat(key, v); applyVolume(); }
            else if (key.equals("fade")) { fadeMs = (int) (v * 1000); e.putInt(key, fadeMs); applyVolume(); }
            else if (key.equals("speed")) { speed = v; applySpeed(); }
        } catch (Throwable t) { }
        e.apply();
    }

    // ---------- notification / session ----------
    void loadArt(final String url) {
        if (url == null || url.length() == 0 || url.equals(artFor)) return;
        artFor = url; artBmp = null;
        new Thread(new Runnable() { public void run() {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(8000); c.setReadTimeout(10000);
                InputStream in = c.getInputStream();
                final Bitmap b = BitmapFactory.decodeStream(in);
                in.close();
                if (b != null) h.post(new Runnable() { public void run() {
                    if (url.equals(artFor)) { artBmp = Bitmap.createScaledBitmap(b, 512, 512, true); updateAll(); }
                } });
            } catch (Exception e) { }
        } }).start();
    }

    PendingIntent act(String a, int code) {
        Intent i = new Intent(this, PlayerService.class).setAction(a);
        return PendingIntent.getService(this, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    Notification.Action action(int icon, String title, String a, int code) {
        return new Notification.Action.Builder(Icon.createWithResource(this, icon), title, act(a, code)).build();
    }

    Notification buildNotif() {
        JSONObject t = cur();
        String title = t == null ? "DJ Hwaity" : t.optString("title");
        String artist = t == null ? "" : t.optString("artist");
        Intent open = new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = new Notification.Builder(this, CH)
                .setSmallIcon(R.drawable.ic_stat_music)
                .setColor(0xFF7AA2FF)
                .setContentTitle(title).setContentText(artist)
                .setContentIntent(pi).setOnlyAlertOnce(true).setShowWhen(false)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .addAction(action(android.R.drawable.ic_media_previous, "Previous", A_PREV, 1))
                .addAction(cPlaying ? action(android.R.drawable.ic_media_pause, "Pause", A_TOGGLE, 2)
                                    : action(android.R.drawable.ic_media_play, "Play", A_TOGGLE, 2))
                .addAction(action(android.R.drawable.ic_media_next, "Next", A_NEXT, 3))
                .setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken()).setShowActionsInCompactView(0, 1, 2));
        if (artBmp != null) b.setLargeIcon(artBmp);
        return b.build();
    }

    void updateAll() {
        try {
            JSONObject t = cur();
            MediaMetadata.Builder mb = new MediaMetadata.Builder();
            if (t != null) {
                mb.putString(MediaMetadata.METADATA_KEY_TITLE, t.optString("title"));
                mb.putString(MediaMetadata.METADATA_KEY_ARTIST, t.optString("artist"));
                mb.putLong(MediaMetadata.METADATA_KEY_DURATION, cDur > 0 ? cDur : (long) (t.optDouble("dur", 0) * 1000));
                if (artBmp != null) mb.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, artBmp);
            }
            session.setMetadata(mb.build());
            int st = cPlaying ? PlaybackState.STATE_PLAYING : (buffering ? PlaybackState.STATE_BUFFERING : PlaybackState.STATE_PAUSED);
            session.setPlaybackState(new PlaybackState.Builder()
                    .setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE
                            | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS | PlaybackState.ACTION_SEEK_TO)
                    .setState(st, cPos, cPlaying ? speed : 0f).build());
            Notification n = buildNotif();
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(7, n);
            if (!fgStarted && (cPlaying || wantPlay)) startFg(n);
        } catch (Exception e) { }
    }

    // ---------- static API for the WebView bridge (any thread) ----------
    static void post(Runnable r) { if (inst != null) inst.h.post(r); }

    static void setQueue(final Context c, final String json, final int start, final boolean play) {
        if (inst != null) {
            inst.h.post(new Runnable() { public void run() { inst.setQueueInternal(json, start, play); } });
        } else {
            pendingQueue = json; pendingStart = start; pendingPlay = play;
            Intent i = new Intent(c, PlayerService.class);
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
        }
    }
    static void play() { post(new Runnable() { public void run() { inst.doPlay(); } }); }
    static void pause() { post(new Runnable() { public void run() { inst.doPause(); } }); }
    static void toggle() { post(new Runnable() { public void run() { if (inst.cPlaying) inst.doPause(); else inst.doPlay(); } }); }
    static void next() { post(new Runnable() { public void run() { inst.doNext(false); } }); }
    static void prev() { post(new Runnable() { public void run() { inst.doPrev(); } }); }
    static void seek(final int ms) { post(new Runnable() { public void run() { inst.doSeek(ms); } }); }
    static void setShuffle(final boolean b) { post(new Runnable() { public void run() { inst.shuffle = b; } }); }
    static void setRepeat(final int m) { post(new Runnable() { public void run() { inst.repeat = m; } }); }
    static void setFxVal(final String k, final float v) { post(new Runnable() { public void run() { inst.setFx(k, v); } }); }
    static void retry() { post(new Runnable() { public void run() { inst.wantPlay = true; inst.loadCurrent(); } }); }
    static void sleep(final int minutes) { post(new Runnable() { public void run() { inst.sleepAt = minutes > 0 ? System.currentTimeMillis() + minutes * 60000L : 0; } }); }

    static String state() {
        PlayerService s = inst;
        if (s == null) return "{\"playing\":false,\"pos\":0,\"dur\":0,\"idx\":-1}";
        long left = s.sleepAt > 0 ? Math.max(0, (s.sleepAt - System.currentTimeMillis()) / 1000) : 0;
        return "{\"playing\":" + s.cPlaying + ",\"pos\":" + s.cPos + ",\"dur\":" + s.cDur + ",\"idx\":" + s.cIdx
                + ",\"buf\":" + s.cBuffering + ",\"sleep\":" + left + ",\"src\":\"" + s.cSrc + "\",\"err\":" + org.json.JSONObject.quote(s.cErr)
                + ",\"sub\":" + org.json.JSONObject.quote(s.cSub) + ",\"suba\":" + org.json.JSONObject.quote(s.cSubA)
                + ",\"shuffle\":" + s.shuffle + ",\"repeat\":" + s.repeat + "}";
    }

    static String fxInfo() { return inst == null ? "{}" : inst.fxInfoJson(); }

    // Full queue as last handed to the engine, so a reloaded page can rehydrate.
    static String queueJson() { PlayerService s = inst; return s == null ? "[]" : s.qJsonCache; }

    @Override public void onTaskRemoved(Intent rootIntent) { super.onTaskRemoved(rootIntent); }

    @Override public void onDestroy() {
        try { unregisterReceiver(noisy); } catch (Exception e) { }
        h.removeCallbacksAndMessages(null);
        try { if (player != null) player.release(); } catch (Exception e) { }
        try { if (cache != null) cache.release(); } catch (Exception e) { }
        try { session.release(); } catch (Exception e) { }
        try { ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).cancel(7); } catch (Exception e) { }
        if (wl != null && wl.isHeld()) wl.release();
        inst = null;
        super.onDestroy();
    }
}
