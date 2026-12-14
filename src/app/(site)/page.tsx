import { Suspense } from "react";
import { Levha, LevhaIskelet } from "@/components/Levha";

function Kurallar() {
  return (
    <div className="kurallar">
      <div><strong>Ücretsiz iptal</strong>Alış saatinden 24 saat öncesine kadar. Son 24 saatte en fazla 1 günlük ücret alınır.</div>
      <div><strong>Geç iadede 1 saat tolerans</strong>İlk 1 saatlik gecikme için ücret alınmaz.</div>
      <div><strong>Depozito 7 gün içinde iade</strong>Provizyon, araç iade edildikten sonra en geç 7 gün içinde kaldırılır.</div>
    </div>
  );
}

export default function AnaSayfa() {
  return (
    <>
      <Suspense fallback={<LevhaIskelet />}>
        <Levha />
      </Suspense>
      <section className="icerik-alan">
        <div className="sonuc-bas">
          <h2>Teslimde sizi neler bekliyor?</h2>
          <p>Kimliğinizin fotokopisi alınmaz; bilgiler yalnızca görülerek doğrulanır.</p>
        </div>
        <div className="kurallar" style={{ marginTop: 0 }}>
          <div><strong>1. Kimlik ve ehliyet kontrolü</strong>Bilgileriniz rezervasyondaki bilgilerle karşılaştırılır ve kiralık araç bildirimi (KABİS) yapılır.</div>
          <div><strong>2. Taşıt teslim belgesi</strong>Aracın km&apos;si, yakıt seviyesi ve varsa mevcut hasarları fotoğraflarıyla birlikte tablette kaydedilir.</div>
          <div><strong>3. Sözleşme onayı</strong>Sözleşmeyi telefonunuza gelen kodla onaylarsınız; bir kopyası e-postanıza gönderilir.</div>
        </div>
        <Kurallar />
      </section>
    </>
  );
}
