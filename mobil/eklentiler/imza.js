// Android sürüm imzası (Continuous Native Generation): android/ klasörü her prebuild'de yeniden üretildiği için
// imza ayarı elle değil bu eklentiyle eklenir. Anahtar deposu ve parolalar depoda DEĞİL, geliştiricinin
// ~/.gradle/gradle.properties dosyasındadır (ANAHTAR_IMZA_DOSYASI, ANAHTAR_IMZA_TAKMA_AD, ANAHTAR_IMZA_PAROLA).
// Bu bilgiler yoksa sürüm derlemesi Expo'nun varsayılan hata ayıklama imzasıyla yapılır.
const { withAppBuildGradle } = require("expo/config-plugins");

const IMZA = `
        release {
            if (project.hasProperty('ANAHTAR_IMZA_DOSYASI')) {
                storeFile file(ANAHTAR_IMZA_DOSYASI)
                storePassword ANAHTAR_IMZA_PAROLA
                keyAlias ANAHTAR_IMZA_TAKMA_AD
                keyPassword ANAHTAR_IMZA_PAROLA
            }
        }`;

module.exports = function imzaEklentisi(config) {
  return withAppBuildGradle(config, (c) => {
    let g = c.modResults.contents;
    if (g.includes("ANAHTAR_IMZA_DOSYASI")) return c;
    // signingConfigs { debug { ... } } bloğunun sonuna release imzası eklenir
    g = g.replace(/(signingConfigs\s*\{[\s\S]*?debug\s*\{[\s\S]*?\n\s*\})/, `$1${IMZA}`);
    // release derleme türü, anahtar tanımlıysa release imzasını kullanır
    g = g.replace(/(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
      "$1signingConfig project.hasProperty('ANAHTAR_IMZA_DOSYASI') ? signingConfigs.release : signingConfigs.debug");
    c.modResults.contents = g;
    return c;
  });
};
