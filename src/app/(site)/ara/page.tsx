import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { AracSilueti, Yukleniyor } from "@/components/ortak";
import { Levha, LevhaIskelet } from "@/components/Levha";
import { aramaCoz, aramaSorgusu, subeDenetle } from "@/lib/arama";
import { db } from "@/lib/db";
import { tl } from "@/lib/etiketler";
import { fiyatHesapla } from "@/lib/fiyat";
import { musaitAdet } from "@/lib/kurallar";
import { yaz } from "@/lib/zaman";

export const metadata = { title: "Müsait araçlar" };

type Sp = Promise<Record<string, string | string[] | undefined>>;

async function Sonuclar({ searchParams }: { searchParams: Sp }) {
  const sp = await searchParams;
  await io();
  const { p, hata: aramaHatasi, ham } = aramaCoz(sp);
  const hata = aramaHatasi ?? (p ? await subeDenetle(p) : null);
  return (
    <>
      <Levha deger={ham} baslik="Tarihleri değiştirmek ister misiniz?" />
      <section className="icerik-alan">
        {hata || !p ? <div className="hata-kutusu">{hata}</div> : <SinifListesi p={p} ham={ham} />}
      </section>
    </>
  );
}

async function SinifListesi({ p, ham }: { p: NonNullable<ReturnType<typeof aramaCoz>["p"]>; ham: Record<string, string> }) {
  const siniflar = await db.aracSinifi.findMany({ orderBy: { siralama: "asc" } });
  const satirlar = await Promise.all(
    siniflar.map(async (s) => {
      const m = await musaitAdet(db, s.id, p.alis, p.iade);
      const f = fiyatHesapla({ gunlukFiyat: Number(s.gunlukFiyat), depozito: Number(s.depozito), gunlukKmLimiti: s.gunlukKmLimiti }, p.alis, p.iade);
      return { s, m, f };
    }),
  );
  const gun = satirlar[0]?.f.gun ?? 0;
  return (
    <>
      <div className="sonuc-bas">
        <h2>{yaz.kisa(p.alis)} – {yaz.kisa(p.iade)} için araç sınıfları</h2>
        <p>Toplam fiyat {gun} günlük kira bedelidir; ek hizmetler bir sonraki adımda seçilir.</p>
      </div>
      {satirlar.map(({ s, m, f }) => {
        const yok = m.musait === 0;
        return (
          <div className={`sinif${yok ? " yok" : ""}`} key={s.id}>
            <AracSilueti tip={s.ad} soluk={yok} />
            <div>
              <h3>{s.ad}</h3>
              <div className="ornek">{s.ornekler}</div>
              <div className="ozellik">{s.ozellikler}</div>
            </div>
            <div className="kosul">
              {yok ? (
                <>Bu tarihlerde bu sınıfta boşta araç kalmadı.<br />Başka bir sınıfı ya da farklı tarihleri deneyin.</>
              ) : (
                <>
                  Toplam {f.kmHakki.toLocaleString("tr-TR")} km dahil, aşan km başına {Number(s.kmAsimUcreti)} TL.<br />
                  Depozito {tl(f.depozito)} (kart provizyonu).<br />
                  Sürücü en az {s.minYas} yaşında, ehliyet {s.minEhliyetYili} yıllık.
                  {m.musait <= 2 && <><br /><strong style={{ color: "var(--kirmizi)" }}>Bu sınıfta son {m.musait} araç.</strong></>}
                </>
              )}
            </div>
            <div className="fiyat">
              {!yok && <strong>{tl(f.toplam)}</strong>}
              <span>günlük {tl(f.gunlukFiyat)}{f.indirim > 0 ? `, %${Math.round((f.indirim / f.kiraBrut) * 100)} uzun kiralama indirimi` : ""}{f.sezon > 1 ? ", yaz sezonu" : ""}</span>
              {yok ? (
                <span className="dugme" aria-disabled="true">Dolu</span>
              ) : (
                <Link className="dugme" href={`/rezervasyon?${aramaSorgusu(ham, { sinif: s.id })}`}>Bu sınıfı seç</Link>
              )}
            </div>
          </div>
        );
      })}
      <div className="kurallar">
        <div><strong>Ücretsiz iptal</strong>Alış saatinden 24 saat öncesine kadar. Son 24 saatte en fazla 1 günlük ücret alınır.</div>
        <div><strong>Geç iadede 1 saat tolerans</strong>İlk 1 saatlik gecikme için ücret alınmaz.</div>
        <div><strong>Depozito 7 gün içinde iade</strong>Provizyon, araç iade edildikten sonra en geç 7 gün içinde kaldırılır.</div>
      </div>
    </>
  );
}

export default function AraSayfasi({ searchParams }: { searchParams: Sp }) {
  return (
    <Suspense fallback={<><LevhaIskelet /><Yukleniyor metin="Müsait araçlar hesaplanıyor…" /></>}>
      <Sonuclar searchParams={searchParams} />
    </Suspense>
  );
}
