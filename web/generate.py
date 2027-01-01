# Generates the Android project from native/*.java and web/* (run by the GitHub Actions workflow).
import os, shutil, glob
APP = os.environ.get("APP_NAME", "DJ Hwaity")
PKG = "app.music.player"
def w(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "w").write(text)
w("android/settings.gradle", 'pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }\ndependencyResolutionManagement { repositories { google(); mavenCentral(); maven { url \"https://jitpack.io\" } } }\nrootProject.name = "music"\ninclude ":app"\n')
w("android/build.gradle", "plugins { id 'com.android.application' version '8.5.2' apply false }\n")
w("android/gradle.properties", "android.useAndroidX=true\norg.gradle.jvmargs=-Xmx2g\n")
w("android/app/build.gradle", f"""plugins {{ id 'com.android.application' }}
android {{
  namespace '{PKG}'
  compileSdk 34
  defaultConfig {{ applicationId '{PKG}'; minSdk 26; targetSdk 34; versionCode 49; versionName '1.3.44' }}
  compileOptions {{ sourceCompatibility JavaVersion.VERSION_17; targetCompatibility JavaVersion.VERSION_17; coreLibraryDesugaringEnabled true }}
  packaging {{ resources {{ excludes += ['META-INF/INDEX.LIST', 'META-INF/DEPENDENCIES', 'META-INF/LICENSE*', 'META-INF/NOTICE*', 'META-INF/*.kotlin_module', 'META-INF/io.netty.versions.properties'] }} }}
}}
dependencies {{
  implementation 'com.github.TeamNewPipe:NewPipeExtractor:v0.25.2'
  implementation 'androidx.media3:media3-exoplayer:1.4.1'
  implementation 'androidx.media3:media3-datasource:1.4.1'
  implementation 'androidx.media3:media3-database:1.4.1'
  implementation 'androidx.media3:media3-session:1.4.1'
  implementation 'androidx.media3:media3-ui:1.4.1'
  coreLibraryDesugaring 'com.android.tools:desugar_jdk_libs:2.1.5'
}}
""")
man = open("native/AndroidManifest.xml").read().replace("__APP__", APP)
w("android/app/src/main/AndroidManifest.xml", man)
jd = f"android/app/src/main/java/{PKG.replace('.','/')}/"
os.makedirs(jd, exist_ok=True)
for f in glob.glob("native/*.java"):
    shutil.copy(f, jd)
# launcher icon: adaptive icon, dark background with the accent note
w("android/app/src/main/res/values/colors.xml",
  '<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="ic_launcher_background">#0B0E17</color></resources>\n')
w("android/app/src/main/res/drawable/ic_launcher_foreground.xml", open("native/ic_launcher_foreground.xml").read())
w("android/app/src/main/res/drawable/ic_stat_music.xml", '<?xml version="1.0" encoding="utf-8"?>\n<vector xmlns:android="http://schemas.android.com/apk/res/android"\n    android:width="24dp" android:height="24dp"\n    android:viewportWidth="24" android:viewportHeight="24">\n  <path android:fillColor="#FFFFFFFF"\n      android:pathData="M12,3v10.55c-0.59,-0.34 -1.27,-0.55 -2,-0.55 -2.21,0 -4,1.79 -4,4s1.79,4 4,4 4,-1.79 4,-4V7h4V3h-6z"/>\n</vector>\n')
ICON = ('<?xml version="1.0" encoding="utf-8"?>\n'
        '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
        '  <background android:drawable="@color/ic_launcher_background"/>\n'
        '  <foreground android:drawable="@drawable/ic_launcher_foreground"/>\n'
        '</adaptive-icon>\n')
w("android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml", ICON)
w("android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml", ICON)

ad = "android/app/src/main/assets/"
os.makedirs(ad, exist_ok=True)
for f in ["index.html", "style.css", "ytm.js", "app.js"]:
    shutil.copy("web/" + f, ad + f)
shutil.copy("native/po_token.js", ad + "po_token.js")

/* v49 offline fix */
