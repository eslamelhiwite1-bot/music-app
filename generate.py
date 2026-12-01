# Generates the Android project around index.html (run by the GitHub Actions workflow).
import os, shutil
APP = os.environ.get("APP_NAME", "DJ Hwaity")
PKG = "app.music.player"
def w(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "w").write(text)
w("android/settings.gradle", 'pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }\ndependencyResolutionManagement { repositories { google(); mavenCentral() } }\nrootProject.name = "music"\ninclude ":app"\n')
w("android/build.gradle", "plugins { id 'com.android.application' version '8.5.2' apply false }\n")
w("android/gradle.properties", "android.useAndroidX=true\norg.gradle.jvmargs=-Xmx2g\n")
w("android/app/build.gradle", f"""plugins {{ id 'com.android.application' }}
android {{
  namespace '{PKG}'
  compileSdk 34
  defaultConfig {{ applicationId '{PKG}'; minSdk 24; targetSdk 34; versionCode 1; versionName '0.1' }}
  compileOptions {{ sourceCompatibility JavaVersion.VERSION_17; targetCompatibility JavaVersion.VERSION_17 }}
}}
""")
w("android/app/src/main/AndroidManifest.xml", f"""<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <uses-permission android:name="android.permission.INTERNET"/>
  <application android:label="{APP}" android:usesCleartextTraffic="true" android:theme="@android:style/Theme.DeviceDefault.NoActionBar">
    <activity android:name=".MainActivity" android:exported="true" android:configChanges="orientation|screenSize|keyboardHidden">
      <intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter>
    </activity>
  </application>
</manifest>
""")
w(f"android/app/src/main/java/{PKG.replace('.','/')}/MainActivity.java", f"""package {PKG};
import android.app.Activity; import android.os.Bundle; import android.webkit.*; import android.util.Base64;
import java.io.*; import java.net.*;
public class MainActivity extends Activity {{
  WebView wv;
  @Override protected void onCreate(Bundle b) {{
    super.onCreate(b);
    wv = new WebView(this); setContentView(wv);
    WebSettings s = wv.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowUniversalAccessFromFileURLs(true);
    wv.addJavascriptInterface(new Object() {{
      @JavascriptInterface public void get(final int id, final String url) {{
        new Thread(new Runnable() {{ public void run() {{
          String out = "";
          try {{
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(10000); c.setReadTimeout(12000); c.setInstanceFollowRedirects(true);
            c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 13) DJHwaity");
            InputStream in = c.getResponseCode() >= 400 ? c.getErrorStream() : c.getInputStream();
            ByteArrayOutputStream bo = new ByteArrayOutputStream(); byte[] buf = new byte[8192]; int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            out = bo.toString("UTF-8");
          }} catch (Exception e) {{ out = ""; }}
          final String js = "window.__nres(" + id + ",'" + Base64.encodeToString(out.getBytes(), Base64.NO_WRAP) + "')";
          runOnUiThread(new Runnable() {{ public void run() {{ wv.evaluateJavascript(js, null); }} }});
        }} }}).start();
      }}
    }}, "Native");
    wv.setWebViewClient(new WebViewClient()); wv.setWebChromeClient(new WebChromeClient());
    wv.loadUrl("file:///android_asset/index.html");
  }}
  @Override public void onBackPressed() {{ wv.evaluateJavascript("(function(){{var f=document.getElementById('full');if(f.style.display=='flex'){{f.style.display='none';return 1}}return 0}})()", new ValueCallback<String>() {{ public void onReceiveValue(String v) {{ if (!"1".equals(v)) MainActivity.super.onBackPressed(); }} }}); }}
}}
""")
os.makedirs("android/app/src/main/assets", exist_ok=True)
shutil.copy("index.html", "android/app/src/main/assets/index.html")
