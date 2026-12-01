# Generates the Android project from native/*.java and web/* (run by the GitHub Actions workflow).
import os, shutil, glob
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
  defaultConfig {{ applicationId '{PKG}'; minSdk 26; targetSdk 34; versionCode 2; versionName '1.0' }}
  compileOptions {{ sourceCompatibility JavaVersion.VERSION_17; targetCompatibility JavaVersion.VERSION_17 }}
}}
""")
man = open("native/AndroidManifest.xml").read().replace("__APP__", APP)
w("android/app/src/main/AndroidManifest.xml", man)
jd = f"android/app/src/main/java/{PKG.replace('.','/')}/"
os.makedirs(jd, exist_ok=True)
for f in glob.glob("native/*.java"):
    shutil.copy(f, jd)
ad = "android/app/src/main/assets/"
os.makedirs(ad, exist_ok=True)
for f in ["index.html", "style.css", "ytm.js", "app.js"]:
    shutil.copy("web/" + f, ad + f)
