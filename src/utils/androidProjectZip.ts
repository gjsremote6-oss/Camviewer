import JSZip from 'jszip';
import {buildAndroidKotlinCode} from '../data/cameraPresets';
import type {CameraItem} from '../types/camera';

const SETTINGS_GRADLE_KTS = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "LensaCam"
include(":app")
`;

const ROOT_BUILD_GRADLE_KTS = `plugins {
    id("com.android.application") version "8.7.2" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.0.21" apply false
}
`;

const GRADLE_PROPERTIES = `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`;

const APP_BUILD_GRADLE_KTS = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "id.lensacam.player"
    compileSdk = 35

    defaultConfig {
        applicationId = "id.lensacam.player"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    implementation(platform("androidx.compose:compose-bom:2024.12.01"))
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.ui:ui")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
    implementation("org.videolan.android:libvlc-all:3.6.0")
}
`;

const ANDROID_MANIFEST_XML = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.ACCESS_WIFI_STATE" />
    <uses-permission android:name="android.permission.CHANGE_WIFI_MULTICAST_STATE" />

    <application
        android:allowBackup="true"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.LensaCam"
        android:usesCleartextTraffic="true">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:configChanges="orientation|screenSize|keyboardHidden">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`;

const STRINGS_XML = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">LensaCam</string>
</resources>
`;

const THEMES_XML = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.LensaCam" parent="android:Theme.Material.NoActionBar" />
</resources>
`;

const GITHUB_WORKFLOW_YML = `name: Build Android APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: "17"

      - name: Setup Android SDK licenses
        run: |
          if [ -d "$ANDROID_HOME/cmdline-tools/latest/bin" ]; then
            yes | "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" --licenses > /dev/null 2>&1 || true
          fi

      - name: Setup Gradle 8.9
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: "8.9"

      - name: Build Debug APK
        run: gradle assembleDebug --no-daemon

      - name: Upload APK Artifact
        uses: actions/upload-artifact@v4
        with:
          name: LensaCam-debug-apk
          path: app/build/outputs/apk/debug/app-debug.apk
`;

const README_ID = `# LensaCam Android (Native RTSP / ONVIF)

Proyek Android siap build menggunakan **Jetpack Compose + LibVLC 3.6.0**.
Mendukung:
- Koneksi otomatis ke **Wi-Fi AP kamera tanpa internet** (\`bindProcessToNetwork\`)
- Pencarian kamera otomatis lewat **ONVIF WS-Discovery** & pemindai subnet **port 554**
- Percobaan otomatis **13 path RTSP** populer (V380, Yoosee, ICSee/XMeye, Hikvision, Dahua/IMOU, EZVIZ, Tapo, Reolink, Uniview, Tuya, Z-IOT Cam, FtyCamPro/FryCamPro)

## Cara 1: Build APK otomatis lewat GitHub (Tanpa install Android Studio)
1. Ekstrak file ZIP ini.
2. Buat repositori baru di GitHub.com (public/private).
3. Upload seluruh isi folder ini ke repositori tersebut (termasuk folder \`.github/workflows/build-apk.yml\`).
4. Buka tab **Actions** di GitHub, tunggu workflow **Build Android APK** selesai (~2 menit).
5. Unduh artifact **LensaCam-debug-apk**, ekstrak, lalu install \`app-debug.apk\` di HP Android.

## Cara 2: Build lewat Android Studio di PC/Laptop
1. Ekstrak ZIP ini lalu buka foldernya di **Android Studio**.
2. Tunggu proses Gradle Sync selesai.
3. Klik menu **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
4. Install file \`app/build/outputs/apk/debug/app-debug.apk\` ke HP Android Anda.

Catatan: Kamera dengan firmware P2P tertutup (seperti sebagian unit Z-IOT Cam / FtyCamPro / FryCamPro) tidak membuka port RTSP 554 secara bawaan, sehingga hanya bisa dibuka lewat aplikasi resminya kecuali revisi hardware Anda mendukung RTSP/ONVIF.
`;

export async function downloadAndroidProjectZip(
  activeCamera: CameraItem | null,
): Promise<void> {
  const zip = new JSZip();
  zip.file('settings.gradle.kts', SETTINGS_GRADLE_KTS);
  zip.file('build.gradle.kts', ROOT_BUILD_GRADLE_KTS);
  zip.file('gradle.properties', GRADLE_PROPERTIES);
  zip.file('README.md', README_ID);
  zip.file('.github/workflows/build-apk.yml', GITHUB_WORKFLOW_YML);
  zip.file('app/build.gradle.kts', APP_BUILD_GRADLE_KTS);
  zip.file('app/src/main/AndroidManifest.xml', ANDROID_MANIFEST_XML);
  zip.file('app/src/main/res/values/strings.xml', STRINGS_XML);
  zip.file('app/src/main/res/values/themes.xml', THEMES_XML);
  zip.file(
    'app/src/main/java/id/lensacam/player/MainActivity.kt',
    buildAndroidKotlinCode(activeCamera),
  );

  const blob = await zip.generateAsync({type: 'blob'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'LensaCam-Android-APK-Project.zip';
  link.click();
  URL.revokeObjectURL(url);
}
