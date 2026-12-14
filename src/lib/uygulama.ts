/** Mobil uygulamanın dağıtım bilgileri: web sitesindeki indirme sayfası ve API'nin sürüm uç noktası kullanır. */
export const UYGULAMA = {
  ad: "Anahtar Araç Kiralama",
  surum: "1.0.0",
  depo: "https://github.com/clumsy28/anahtar-kiralama",
  apk: "https://github.com/clumsy28/anahtar-kiralama/releases/latest/download/anahtar-kiralama.apk",
  surumler: "https://github.com/clumsy28/anahtar-kiralama/releases",
  apkBoyutMb: null as number | null,
  apkSha256: null as string | null,
  /** App Store Connect'te TestFlight herkese açık bağlantısı oluşturulduğunda doldurulur. */
  testflight: null as string | null,
  enDusukAndroid: "Android 7.0",
  enDusukIos: "iOS 16.4",
};
