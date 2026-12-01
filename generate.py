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
import android.app.Activity; import android.os.Bundle; import android.webkit.*;
public class MainActivity extends Activity {{
  WebView wv;
  @Override protected void onCreate(Bundle b) {{
    super.onCreate(b);
    wv = new WebView(this); setContentView(wv);
    WebSettings s = wv.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
    wv.setWebViewClient(new WebViewClient()); wv.setWebChromeClient(new WebChromeClient());
    wv.loadUrl("file:///android_asset/index.html");
  }}
  @Override public void onBackPressed() {{ if (wv.canGoBack()) wv.goBack(); else super.onBackPressed(); }}
}}
""")
os.makedirs("android/app/src/main/assets", exist_ok=True)
shutil.copy("index.html", "android/app/src/main/assets/index.html")
