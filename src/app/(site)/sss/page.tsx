import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { YAKIT_BIRIM_UCRET } from "@/lib/fiyat";

export const metadata = { title: "Sık sorulan sorular" };

/** Yaş ve ehliyet koşulları veritabanındaki sınıf tanımlarından okunur; böylece fiyat sayfasıyla hep aynı kalır. */
async function YasTablosu() {
  await io();
  const siniflar = await db.aracSinifi.findMany({ orderBy: { siralama: "asc" } });
  return (
    <table className="liste sss-tablo">
      <thead><tr><th>Araç sınıfı</th><th>En küçük yaş</th><th>Ehliyet süresi</th></tr></thead>
      <tbody>{siniflar.map((s) => <tr key={s.id}><td>{s.ad}</td><td>{s.minYas}</td><td>{s.minEhliyetYili} yıl</td></tr>)}</tbody>
    </table>
  );
}

const Soru = ({ s, children, acik }: { s: string; children: React.ReactNode; acik?: boolean }) => (
  <details className="sss" open={acik}>
    <summary>{s}</summary>
    <div>{children}</div>
  </details>
);

export default function Sss() {
  return (
    <div className="sayfa-dar metin">
      <h1>Sık sorulan sorular</h1>

      <h2>Rezervasyon</h2>
      <Soru s="Araç kiralamak için hangi belgeler gerekiyor?" acik>
        <p>T.C. kimlik kartınız (yabancı uyruklu müşteriler için pasaport), geçerli sürücü belgeniz ve depozito provizyonu için adınıza düzenlenmiş bir kredi kartı yeterlidir. Belgeleriniz teslimde görülerek kontrol edilir, fotokopisi alınmaz.</p>
      </Soru>
      <Soru s="Kaç yaşında araç kiralayabilirim?">
        <p>Yaş ve ehliyet süresi koşulu araç sınıfına göre değişir:</p>
        <Suspense fallback={<p>Yükleniyor…</p>}><YasTablosu /></Suspense>
      </Soru>
      <Soru s="Üye olmadan rezervasyon yapabilir miyim?">
        <p>Evet. Rezervasyonunuzu daha sonra <Link href="/rezervasyon-sorgula">rezervasyon numaranız ve soyadınızla</Link> görüntüleyip iptal edebilirsiniz. Üye olursanız sürücü bilgileriniz bir sonraki rezervasyonda hazır gelir ve bütün rezervasyonlarınızı <Link href="/hesap">Hesabım</Link> sayfasında görürsünüz.</p>
      </Soru>
      <Soru s="Ödemeyi ne zaman yapıyorum?">
        <p>Rezervasyon sırasında 1 günlük kira tutarı kapora olarak kartınızdan alınır. Kalan tutar aracı teslim alırken ödenir. Kapora 30 dakika içinde ödenmezse rezervasyon kendiliğinden iptal olur.</p>
      </Soru>
      <Soru s="Rezervasyonumu nasıl iptal ederim?">
        <p>Üyeyseniz Hesabım &gt; Rezervasyonlarım sayfasından, değilseniz Rezervasyon sorgula sayfasından iptal edebilirsiniz. Alış saatine 24 saatten fazla varsa iptal ücretsizdir ve kapora 7 gün içinde kartınıza iade edilir. Son 24 saatte yapılan iptallerde en fazla 1 günlük kira bedeli kesilir.</p>
      </Soru>

      <h2>Teslim ve iade</h2>
      <Soru s="Aracı teslim alırken neler oluyor?">
        <p>Görevlimiz kimlik ve ehliyetinizi kontrol eder, kiralık araç bildirimini (KABİS) yapar ve aracın km&apos;sini, yakıt seviyesini ve varsa hasarlarını fotoğraflarıyla birlikte teslim belgesine kaydeder. Sözleşmeyi telefonunuza gelen kodla onaylarsınız.</p>
      </Soru>
      <Soru s="Aracı farklı bir şubeye bırakabilir miyim?">
        <p>Evet, Kozyatağı, Ataşehir ve Sabiha Gökçen Havalimanı arasında farklı noktaya iade için ek ücret alınmaz. <Link href="/subeler">Şubelerimizin</Link> çalışma saatlerine dikkat edin.</p>
      </Soru>
      <Soru s="Geç kalırsam ne olur?">
        <p>İadede ilk 1 saatlik gecikme ücretlendirilmez. Daha uzun gecikmelerde her başlayan 24 saat için 1 günlük kira alınır. Teslim almaya gelemeyecekseniz rezervasyonunuzu iptal edin; aksi hâlde araç 1–6 günlük kiralamalarda 12 saat bekletilir.</p>
      </Soru>
      <Soru s="Yakıt ve km sınırı nasıl uygulanıyor?">
        <p>Aracı aldığınız yakıt (elektrikli araçlarda şarj) seviyesinde iade etmeniz beklenir. Eksik her 1/8 depo için {YAKIT_BIRIM_UCRET} TL yansıtılır. Günlük km hakkı araç sınıfına göre 150 veya 200 km&apos;dir; aşan km <Link href="/araclar">araç sınıfına göre</Link> ücretlendirilir.</p>
      </Soru>
      <Soru s="Depozito ne zaman iade edilir?">
        <p>Depozito kartınızdan provizyon olarak alınır, yani tutar çekilmez, bloke edilir. Provizyon araç iade edildikten sonra en geç 7 gün içinde kaldırılır.</p>
      </Soru>

      <h2>Ceza, HGS ve hasar</h2>
      <Soru s="Kiralama sırasında aldığım trafik cezası ne olur?">
        <p>Kiralama bilgileri KABİS&apos;e bildirildiği için trafik cezaları doğrudan kiracı adına düzenlenir. Size ayrıca SMS ve e-postayla bilgi verilir; itiraz süreniz tebliğden itibaren 15 gündür.</p>
      </Soru>
      <Soru s="HGS geçişleri nasıl ödeniyor?">
        <p>Araçlarımızda HGS etiketi ücretsiz olarak bulunur. Köprü ve otoyol geçişleriniz iadede ya da sonradan, önceden bilgi verilerek yansıtılır.</p>
      </Soru>
      <Soru s="Araç hasar görürse ne yapmalıyım?">
        <p>Kaza durumunda önce güvenliğinizi sağlayın ve kaza tespit tutanağı düzenleyin, ardından şubemize haber verin. Kasko kira bedeline dahildir; hasar bedeli yalnızca bağımsız ekspertiz raporuna ve teslim/iade belgelerine dayanılarak yansıtılabilir.</p>
      </Soru>
    </div>
  );
}
