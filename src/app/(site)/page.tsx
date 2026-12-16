import Link from "next/link";
import { Suspense } from "react";
import { Levha, LevhaIskelet } from "@/components/Levha";
import { SinifKartlari, SinifKartlariIskelet } from "@/components/SinifKartlari";

export default function AnaSayfa() {
  return (
    <>
      <Suspense fallback={<LevhaIskelet />}>
        <Levha />
      </Suspense>

      <section className="icerik-alan">
        <div className="sonuc-bas">
          <h2>Araç sınıflarımız</h2>
          <Link href="/araclar">Bütün araçları gör</Link>
        </div>
        <Suspense fallback={<SinifKartlariIskelet />}><SinifKartlari /></Suspense>
      </section>

      <section className="icerik-alan bant">
        <div className="sonuc-bas">
          <h2>Teslimde sizi neler bekliyor?</h2>
          <p>Kimliğinizin fotokopisi alınmaz; bilgiler yalnızca görülerek doğrulanır.</p>
        </div>
        <div className="kurallar adimli">
          <div><i>1</i><strong>Kimlik ve ehliyet kontrolü</strong>Bilgileriniz rezervasyondaki bilgilerle karşılaştırılır ve kiralık araç bildirimi (KABİS) yapılır.</div>
          <div><i>2</i><strong>Taşıt teslim belgesi</strong>Aracın km&apos;si, yakıt seviyesi ve varsa mevcut hasarları fotoğraflarıyla birlikte tablette kaydedilir.</div>
          <div><i>3</i><strong>Sözleşme onayı</strong>Sözleşmeyi telefonunuza gelen kodla onaylarsınız; bir kopyası e-postanıza gönderilir.</div>
        </div>
      </section>

      <section className="icerik-alan">
        <div className="kurallar" style={{ marginTop: 0 }}>
          <div><strong>Ücretsiz iptal</strong>Alış saatinden 24 saat öncesine kadar. Son 24 saatte en fazla 1 günlük ücret alınır.</div>
          <div><strong>Geç iadede 1 saat tolerans</strong>İlk 1 saatlik gecikme için ücret alınmaz.</div>
          <div><strong>Depozito 7 gün içinde iade</strong>Provizyon, araç iade edildikten sonra en geç 7 gün içinde kaldırılır.</div>
        </div>
        <div className="uyelik-bandi">
          <div>
            <h2>Bir sonraki kiralamanız daha hızlı olsun</h2>
            <p>Üye olun; sürücü bilgileriniz rezervasyon formuna kendiliğinden gelsin, bütün rezervasyonlarınızı tek ekrandan yönetin.</p>
          </div>
          <div className="eylemler">
            <Link className="dugme sari" href="/hesap/uye-ol">Üye ol</Link>
            <Link className="dugme ikincil" href="/hesap/giris">Giriş yap</Link>
          </div>
        </div>
      </section>
    </>
  );
}
