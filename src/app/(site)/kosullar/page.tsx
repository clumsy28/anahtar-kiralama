export const metadata = { title: "Kiralama koşulları" };

export default function Kosullar() {
  return (
    <div className="sayfa-dar metin">
      <h1>Kiralama koşulları ve ön bilgilendirme</h1>
      <p style={{ color: "var(--gri)" }}>
        Bu sayfa, Motorlu Kara Taşıtlarının Kiralanması Hakkında Yönetmelik (Resmî Gazete, 15.08.2026, Sayı: 33341) esas alınarak
        hazırlanmış örnek bir ön bilgilendirme metnidir. Anahtar Araç Kiralama kurgusal bir işletmedir.
      </p>
      <h2>Rezervasyon ve iptal</h2>
      <ul>
        <li>Çevrim içi rezervasyonda 1 günlük kira tutarında kapora alınır; kalan tutar teslimde ödenir.</li>
        <li>Rezervasyon, alış saatinden 24 saat öncesine kadar ücretsiz iptal edilebilir. Son 24 saatte yapılan iptallerde en fazla 1 günlük kira bedeli kesilir. İadeler 7 gün içinde yapılır.</li>
        <li>Teslim almaya gelinmezse araç, 1–6 günlük kiralamalarda en az 12 saat, 7 gün ve üzeri kiralamalarda en az 1 gün bekletilir.</li>
        <li>Rezerve edilen sınıfta araç bulunamazsa aynı veya daha üst sınıftan bir araç ek ücret alınmadan verilir.</li>
      </ul>
      <h2>Teslim ve iade</h2>
      <ul>
        <li>Teslimde kimlik ve ehliyet görülerek doğrulanır; fotokopisi alınmaz. Kiracı bilgileri yasal zorunluluk gereği Emniyet Genel Müdürlüğü&apos;nün Kiralık Araç Bildirim Sistemi&apos;ne (KABİS) bildirilir.</li>
        <li>Teslimde ve iadede aracın km&apos;si, yakıt veya şarj seviyesi ve hasarları fotoğraflarıyla birlikte taşıt teslim ve iade belgelerine kaydedilir; belgelerin birer kopyası size gönderilir.</li>
        <li>İadede 1 saate kadar gecikme ücretlendirilmez. Daha uzun gecikmelerde her başlayan 24 saat için günlük kira alınır.</li>
        <li>Günlük en az 150 km (7 gün ve üzeri kiralamalarda 100 km) kullanım hakkı vardır; aşan km araç sınıfına göre ücretlendirilir.</li>
      </ul>
      <h2>Depozito</h2>
      <ul>
        <li>Depozito, kartınızdan provizyon (ön otorizasyon) olarak alınır; 6 güne kadar kiralamalarda 3 günlük, 7–29 günlük kiralamalarda 7 günlük kira tutarını aşamaz.</li>
        <li>Provizyon, araç iade edildikten sonra en geç 7 gün içinde kaldırılır. Depozitodan yapılacak kesintiler (ör. HGS geçişleri) önceden bildirilir.</li>
      </ul>
      <h2>Hasar, ceza ve geçiş ücretleri</h2>
      <ul>
        <li>Kasko ve zorunlu trafik sigortası kira bedeline dahildir. Hasar bedeli yalnızca bağımsız ekspertiz raporuyla ve teslim/iade belgelerine dayanılarak yansıtılabilir.</li>
        <li>Kiralama süresindeki trafik cezaları, KABİS kaydı esas alınarak doğrudan kiracı adına düzenlenir (Karayolları Trafik Kanunu md. 116).</li>
        <li>Araçtaki HGS etiketiyle yapılan köprü ve otoyol geçişleri iadede veya sonradan, önceden bilgi verilerek yansıtılır.</li>
      </ul>
    </div>
  );
}
