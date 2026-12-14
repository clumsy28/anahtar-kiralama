import type { ConfigContext, ExpoConfig } from "expo/config";

/**
 * Sabit ayarlar app.json'dadır (EAS, proje kimliğini oraya yazar). Burada yalnızca ortama göre değişenler eklenir:
 * - EXPO_PUBLIC_API_URL: uygulamanın bağlandığı AKYS sunucusu (varsayılan: yayındaki Vercel adresi).
 * - IOS_BUNDLE_ID: App Store'a yükleyecek geliştirici hesabına göre değiştirilebilir paket kimliği.
 * Yerel bir sunucuya (http://) bağlanan deneme derlemelerinde şifresiz bağlantıya izin verilir.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const api = process.env.EXPO_PUBLIC_API_URL ?? "https://anahtar-kiralama.vercel.app";
  const yerel = api.startsWith("http:");
  return {
    ...config,
    name: config.name ?? "Anahtar",
    slug: config.slug ?? "anahtar-kiralama",
    ios: {
      ...config.ios,
      bundleIdentifier: process.env.IOS_BUNDLE_ID ?? config.ios?.bundleIdentifier,
      infoPlist: {
        ...config.ios?.infoPlist,
        ...(yerel ? { NSAppTransportSecurity: { NSAllowsLocalNetworking: true, NSExceptionDomains: { localhost: { NSExceptionAllowsInsecureHTTPLoads: true } } } } : {}),
      },
    },
    plugins: [
      ...(config.plugins ?? []),
      ["expo-build-properties", { android: { buildArchs: ["armeabi-v7a", "arm64-v8a"], usesCleartextTraffic: yerel } }],
    ],
    extra: { ...config.extra, apiUrl: api },
  };
};
