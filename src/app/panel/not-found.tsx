import Link from "next/link";

/** Panelde olmayan bir kayıt açılmak istenirse (silinmiş, yenilenmiş örnek veri ya da yanlış adres). */
export default function PanelBulunamadi() {
  return (
    <section className="kart" style={{ maxWidth: 560 }}>
      <h2>Kayıt bulunamadı</h2>
      <p>Açmak istediğiniz kayıt yok ya da örnek veriler yenilendiği için numarası değişmiş. Kaydı ilgili listeden arayın.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Link className="dugme" href="/panel">Bugün ekranına dön</Link>
        <Link className="dugme ikincil" href="/panel/rezervasyonlar">Rezervasyonlar</Link>
      </div>
    </section>
  );
}
