import QRCode from "qrcode";
import { UYGULAMA } from "@/lib/uygulama";

export const metadata = { title: "Mobil uygulama" };

/** Android APK'nın indirildiği ve iOS sürümünün dağıtımının anlatıldığı sayfa. QR kod APK bağlantısını taşır. */
export default async function Uygulama() {
  const qr = await QRCode.toString(UYGULAMA.apk, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#22272E", light: "#FFFFFF" } });
  return (
    <div className="sayfa-dar metin">
      <h1>Anahtar mobil uygulaması</h1>
      <p className="giris-metni">
        Telefonunuzdan araç arayın, rezervasyonunuzu ve size gönderilen mesajları takip edin. Şube personeli de aynı
        uygulamayla teslim ve iade belgesini araç başında doldurur: fotoğrafları kamerayla çeker, hasarı krokide işaretler.
      </p>

      <div className="mobil-kartlar">
        <section className="blok" aria-labelledby="android">
          <h2 id="android">Android</h2>
          <div className="qr-satir">
            <div className="qr" role="img" aria-label="APK indirme bağlantısının QR kodu" dangerouslySetInnerHTML={{ __html: qr }} />
            <p>Telefonunuzun kamerasıyla okutun ya da düğmeye dokunun.</p>
          </div>
          <a className="dugme" href={UYGULAMA.apk}>APK dosyasını indir</a>
          <p className="kucuk-not">
            Sürüm {UYGULAMA.surum}, {UYGULAMA.enDusukAndroid} ve üzeri{UYGULAMA.apkBoyutMb ? `, ${UYGULAMA.apkBoyutMb.toLocaleString("tr-TR")} MB` : ""}.
          </p>
          <ol>
            <li>APK dosyasını indirin.</li>
            <li>Telefon sorarsa tarayıcınıza &quot;bu kaynaktan uygulama yükleme&quot; izni verin.</li>
            <li>İndirilen dosyayı açıp kurun. Güncellemeler aynı bağlantıdan yayımlanır.</li>
          </ol>
          {UYGULAMA.apkSha256 && <p className="ozet">SHA-256: {UYGULAMA.apkSha256}</p>}
        </section>

        <section className="blok" aria-labelledby="ios">
          <h2 id="ios">iPhone</h2>
          <p>
            iOS sürümü Android ile aynı kod tabanından derlenir ve App Store Connect üzerinden dağıtılır. Mağaza incelemesi
            tamamlanana kadar uygulama TestFlight daveti ile kurulur.
          </p>
          {UYGULAMA.testflight
            ? <a className="dugme" href={UYGULAMA.testflight}>TestFlight ile kur</a>
            : <p className="kucuk-not">TestFlight bağlantısı yayımlandığında bu sayfaya eklenecek.</p>}
          <p className="kucuk-not">{UYGULAMA.enDusukIos} ve üzeri.</p>
        </section>
      </div>

      <h2>Web sitesi, uygulama ve panel tek sistem</h2>
      <p>
        Uygulama, bu sitenin kullandığı sunucuya ve veritabanına bağlanır; fiyat, müsaitlik, iptal ücreti ve KABİS
        kontrolü gibi kurallar yalnızca sunucuda çalışır. Uygulamadan yapılan bir rezervasyon personel panelinde
        &quot;Mobil uygulama&quot; kanalıyla hemen görünür, valenin telefondan doldurduğu teslim belgesi panelde aynı anda açılır.
        Web sitesinden yaptığınız rezervasyonu da numarası ve telefonunuzun son 4 hanesiyle uygulamaya ekleyebilirsiniz.
      </p>
      <p className="kucuk-not">
        Kaynak kodu ve sürüm notları: <a href={UYGULAMA.surumler}>GitHub</a>. Bu uygulama bir ders prototipidir; gerçek kişisel bilgilerinizi girmeyin.
      </p>
    </div>
  );
}
