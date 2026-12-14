export const metadata = { title: "Aydınlatma metni" };

export default function Aydinlatma() {
  return (
    <div className="sayfa-dar metin">
      <h1>Kişisel verilerin işlenmesine ilişkin aydınlatma metni</h1>
      <p style={{ color: "var(--gri)" }}>Örnek metindir. Anahtar Araç Kiralama kurgusal bir işletmedir; bu prototipte girilen veriler gerçek bir kiralama için kullanılmaz.</p>
      <h2>Veri sorumlusu</h2>
      <p>6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) uyarınca veri sorumlusu Anahtar Araç Kiralama&apos;dır.</p>
      <h2>İşlenen veriler ve amaçları</h2>
      <ul>
        <li><strong>Kimlik ve ehliyet bilgileri:</strong> kiralama sözleşmesinin kurulması, sürücü koşullarının kontrolü ve Kimlik Bildirme Kanunu gereği KABİS bildirimi.</li>
        <li><strong>İletişim ve adres bilgileri:</strong> rezervasyon ve teslim bilgilendirmeleri, trafik cezalarının kiracıya tebliği.</li>
        <li><strong>Araç kullanım bilgileri:</strong> teslim ve iade belgeleri, km, yakıt ve hasar kayıtları.</li>
        <li><strong>Ödeme bilgileri:</strong> kapora, kira ve depozito işlemleri. Kart numarası tarafımızca saklanmaz; ödeme kuruluşu tarafından işlenir.</li>
      </ul>
      <h2>Hukuki sebepler</h2>
      <p>Veriler; kanunlarda açıkça öngörülmesi, sözleşmenin kurulması ve ifası ile hukuki yükümlülüğün yerine getirilmesi hukuki sebeplerine dayanılarak işlenir (KVKK md. 5/2). Kampanya iletileri yalnızca ayrıca vereceğiniz onaya dayanır.</p>
      <h2>Saklama ve güvenlik</h2>
      <p>Kimlik numarası şifreli saklanır, kimlik ve ehliyet görüntüsü alınmaz. Sözleşme ve teslim/iade belgeleri mevzuat gereği 5 yıl saklanır; süresi dolan veriler periyodik olarak imha edilir.</p>
      <h2>Haklarınız</h2>
      <p>KVKK md. 11 kapsamındaki haklarınızı (bilgi talep etme, düzeltme, silme vb.) şubelerimize başvurarak kullanabilirsiniz.</p>
    </div>
  );
}
