#!/usr/bin/env node
// Tek komutla imzalı Android APK: npm run android:apk  →  cikti/anahtar-kiralama.apk
// Gerekenler: JDK 17 ve Android SDK (platform 37, build-tools 37, NDK). Sunucu adresi EXPO_PUBLIC_API_URL ile değiştirilebilir.
// İmza: ~/.gradle/gradle.properties içinde ANAHTAR_IMZA_DOSYASI / ANAHTAR_IMZA_TAKMA_AD / ANAHTAR_IMZA_PAROLA varsa
// sürüm anahtarıyla, yoksa hata ayıklama anahtarıyla imzalanır (yalnızca deneme için).
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const KOK = join(dirname(fileURLToPath(import.meta.url)), "..");
const calistir = (komut, cwd = KOK, env = process.env) => execSync(komut, { cwd, env, stdio: "inherit" });

function javaBul() {
  if (process.env.JAVA_HOME) return process.env.JAVA_HOME;
  for (const aday of ["/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home", "/Library/Java/JavaVirtualMachines/zulu-17.jdk/Contents/Home"]) {
    if (existsSync(aday)) return aday;
  }
  try { return execSync("/usr/libexec/java_home -v 17", { encoding: "utf8" }).trim(); } catch { return undefined; }
}
function sdkBul() {
  return process.env.ANDROID_HOME ?? [join(homedir(), "Library/Android/sdk"), "/opt/homebrew/share/android-commandlinetools", join(homedir(), "Android/Sdk")].find(existsSync);
}

const JAVA_HOME = javaBul(), ANDROID_HOME = sdkBul();
if (!JAVA_HOME) { console.error("JDK 17 bulunamadı. Kurulum: brew install --cask zulu@17"); process.exit(1); }
if (!ANDROID_HOME) { console.error("Android SDK bulunamadı. ANDROID_HOME tanımlayın (Android Studio > SDK Manager)."); process.exit(1); }
const env = { ...process.env, JAVA_HOME, ANDROID_HOME, PATH: `${JAVA_HOME}/bin:${process.env.PATH}` };
console.log(`Sunucu: ${env.EXPO_PUBLIC_API_URL ?? "https://anahtar-kiralama.vercel.app (varsayılan)"}`);

calistir("npx expo prebuild --platform android --clean", KOK, env);
writeFileSync(join(KOK, "android/local.properties"), `sdk.dir=${ANDROID_HOME}\n`);
calistir("./gradlew app:assembleRelease --console=plain", join(KOK, "android"), env);

const kaynak = join(KOK, "android/app/build/outputs/apk/release/app-release.apk");
mkdirSync(join(KOK, "cikti"), { recursive: true });
const hedef = join(KOK, "cikti/anahtar-kiralama.apk");
copyFileSync(kaynak, hedef);
const ozet = createHash("sha256").update(readFileSync(hedef)).digest("hex");
const gp = join(homedir(), ".gradle/gradle.properties");
const imzali = existsSync(gp) && readFileSync(gp, "utf8").includes("ANAHTAR_IMZA_DOSYASI");
console.log(`\nAPK hazır: ${hedef}\nBoyut: ${(statSync(hedef).size / 1048576).toFixed(1)} MB\nSHA-256: ${ozet}`);
console.log(imzali ? "İmza: sürüm anahtarı" : "Uyarı: sürüm anahtarı tanımlı değil; APK hata ayıklama anahtarıyla imzalandı.");
