import { Etiket, LogoIsaret, Plaka } from "@/components/ortak";

export const metadata = { title: "Kurumsal kimlik" };

const RENKLER = [
  { ad: "Levha mavisi", hex: "#0B4F9C", kullanim: "Ana renk: logo, düğmeler, bağlantılar, seçili menü", karsitlik: "Beyaz üzerinde 8,0:1", koyu: true },
  { ad: "Asfalt", hex: "#22272E", kullanim: "Metin, personel panelinin yan menüsü, plaka yazısı", karsitlik: "Beyaz üzerinde 15,0:1", koyu: true },
  { ad: "Yol grisi", hex: "#5B6570", kullanim: "İkincil metin, açıklamalar", karsitlik: "Beyaz üzerinde 5,9:1", koyu: true },
  { ad: "Zemin", hex: "#F2F4F6", kullanim: "Sayfa arka planı", karsitlik: "Asfalt metinle 13,6:1", koyu: false },
  { ad: "Sinyal sarısı", hex: "#F0A500", kullanim: "Bekleyen iş, uyarı, sayaç rozetleri", karsitlik: "Asfalt metinle 7,2:1", koyu: false },
  { ad: "Yeşil", hex: "#1F7A4D", kullanim: "Tamamlanan işlem, kirada", karsitlik: "Beyaz üzerinde 5,3:1", koyu: true },
  { ad: "Kırmızı", hex: "#B3261E", kullanim: "Acil iş, kritik yol, hasar, ceza", karsitlik: "Beyaz üzerinde 6,5:1", koyu: true },
];

function Kilit({ zemin, yazi, alt }: { zemin: string; yazi: string; alt: string }) {
  return (
    <div style={{ background: zemin, borderRadius: 8, padding: "22px 20px", display: "flex", alignItems: "center", gap: 12, border: zemin === "#FFFFFF" ? "1px solid var(--cizgi)" : 0 }}>
      <LogoIsaret boyut={44} />
      <div style={{ color: yazi, fontWeight: 800, fontSize: 26, lineHeight: 1 }}>Anahtar<div style={{ fontSize: 13, fontWeight: 600, color: alt, marginTop: 4 }}>Araç Kiralama</div></div>
    </div>
  );
}

export default function Kimlik() {
  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "30px 24px 48px", display: "flex", flexDirection: "column", gap: 26 }}>
      <div>
        <h1 style={{ fontSize: 30 }}>Kurumsal kimlik</h1>
        <p style={{ color: "var(--gri)", marginTop: 6, maxWidth: 720 }}>
          Anahtar&apos;ın görsel dili trafik levhalarından alınmıştır: bilgi levhalarının mavisi, plakadaki TR şeridi ve
          logodaki araç anahtarı. Ad, kiralamanın en somut anına, anahtarın müşteriye teslim edildiği ana gönderme yapar;
          anahtarın gövdesindeki kesik çizgi bir yol şerididir.
        </p>
      </div>

      <section>
        <h2 style={{ fontSize: 19, marginBottom: 12 }}>Logo</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
          <Kilit zemin="#FFFFFF" yazi="#22272E" alt="#5B6570" />
          <Kilit zemin="#0B4F9C" yazi="#FFFFFF" alt="#CFE0F3" />
          <Kilit zemin="#22272E" yazi="#FFFFFF" alt="#A9B2BC" />
        </div>
        <div style={{ display: "flex", gap: 22, alignItems: "flex-end", marginTop: 14, color: "var(--gri)", fontSize: 13 }}>
          <div style={{ textAlign: "center" }}><LogoIsaret boyut={64} /><div>Uygulama simgesi</div></div>
          <div style={{ textAlign: "center" }}><LogoIsaret boyut={32} /><div>32 px</div></div>
          <div style={{ textAlign: "center" }}><LogoIsaret boyut={16} /><div>16 px (sekme)</div></div>
          <p style={{ maxWidth: 520 }}>İşaretin çevresinde en az işaret yüksekliğinin yarısı kadar boşluk bırakılır. İşaret yalnızca levha mavisi zemin
            ve beyaz anahtarla kullanılır; döndürülmez, gölge veya degrade eklenmez.</p>
        </div>
      </section>

      <section>
        <h2 style={{ fontSize: 19, marginBottom: 12 }}>Renk paleti</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 10 }}>
          {RENKLER.map((r) => (
            <div key={r.hex} style={{ border: "1px solid var(--cizgi)", borderRadius: 8, overflow: "hidden", background: "#fff" }}>
              <div style={{ background: r.hex, height: 78, display: "flex", alignItems: "flex-end", padding: 8, color: r.koyu ? "#fff" : "#22272E", fontWeight: 800, fontSize: 13 }}>{r.hex}</div>
              <div style={{ padding: "8px 9px 10px", fontSize: 12.5, lineHeight: 1.35 }}>
                <strong style={{ fontSize: 13.5 }}>{r.ad}</strong><br />{r.kullanim}<br /><span style={{ color: "var(--gri)" }}>{r.karsitlik}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: 18 }}>
        <div className="blok">
          <h2>Yazı tipi: Overpass</h2>
          <p style={{ fontSize: 13.5, color: "var(--gri)", marginBottom: 12 }}>
            Overpass, karayolu levhalarında kullanılan Highway Gothic&apos;ten türetilmiş açık lisanslı bir yazı tipidir; Türkçe karakterleri
            tam destekler. Tek aile kullanılır, hiyerarşi kalınlık ve boyutla kurulur.
          </p>
          <div style={{ fontSize: 34, fontWeight: 800, lineHeight: 1.1 }}>Başlık, 800 kalınlık, 30 px</div>
          <div style={{ fontSize: 19, fontWeight: 700, marginTop: 6 }}>Alt başlık, 700 kalınlık, 18 px</div>
          <div style={{ fontSize: 15, marginTop: 6 }}>Gövde metni, 400 kalınlık, 15 px. Ağır Ğ ş ı İ ö ç ü – 0123456789</div>
          <div style={{ fontSize: 13, color: "var(--gri)", marginTop: 4 }}>Açıklama metni, 400 kalınlık, 13 px</div>
        </div>
        <div className="blok">
          <h2>Arayüz öğeleri</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
            <Plaka plaka="34 KVB 047" buyuk />
            <Etiket renk="yesil">Teslim edildi</Etiket>
            <Etiket renk="sari">KABİS bekliyor</Etiket>
            <Etiket renk="kirmizi">Atama gerekli</Etiket>
            <Etiket renk="mavi">Hazır</Etiket>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 14 }}>
            <span className="dugme">Birincil düğme</span>
            <span className="dugme ikincil">İkincil düğme</span>
            <span className="dugme" aria-disabled="true">Pasif</span>
          </div>
          <p style={{ fontSize: 13, color: "var(--gri)", marginTop: 12 }}>
            Renklerin anlamı her ekranda aynıdır: yeşil tamamlanan, sarı bekleyen, kırmızı acil, mavi bilgi. Araçlar her yerde plaka çipiyle gösterilir.
          </p>
        </div>
      </section>
    </div>
  );
}
